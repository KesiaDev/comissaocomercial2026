ALTER TABLE public.vendas ADD COLUMN dados_csv boolean NOT NULL DEFAULT true, ADD COLUMN hotmart_evento_em timestamptz;
ALTER TABLE public.meses ADD COLUMN hotmart_sincronizado_em timestamptz, ADD COLUMN hotmart_quantidade integer NOT NULL DEFAULT 0, ADD COLUMN publicado_em timestamptz;
CREATE TABLE public.hotmart_registos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), evento_id text, evento text NOT NULL, transacao text, resultado text NOT NULL, detalhe text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX hotmart_registos_data ON public.hotmart_registos(created_at DESC);
CREATE INDEX hotmart_registos_evento ON public.hotmart_registos(evento_id);
GRANT SELECT ON public.hotmart_registos TO authenticated; GRANT ALL ON public.hotmart_registos TO service_role;
ALTER TABLE public.hotmart_registos ENABLE ROW LEVEL SECURITY;
CREATE POLICY registos_staff ON public.hotmart_registos FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE TABLE public.hotmart_estornos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), transacao text NOT NULL, mes_original text NOT NULL, mes text NOT NULL, estado text NOT NULL, resolvido boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(transacao,estado));
CREATE INDEX hotmart_estornos_mes ON public.hotmart_estornos(mes);
GRANT SELECT, UPDATE ON public.hotmart_estornos TO authenticated; GRANT ALL ON public.hotmart_estornos TO service_role;
ALTER TABLE public.hotmart_estornos ENABLE ROW LEVEL SECURITY;
CREATE POLICY estornos_staff_read ON public.hotmart_estornos FOR SELECT TO authenticated USING(public.is_staff(auth.uid()));
CREATE POLICY estornos_staff_update ON public.hotmart_estornos FOR UPDATE TO authenticated USING(public.is_staff(auth.uid())) WITH CHECK(public.is_staff(auth.uid()));
CREATE OR REPLACE FUNCTION public.receber_venda_hotmart(p_venda jsonb,p_evento_em timestamptz,p_evento_id text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE anterior public.vendas; nova public.vendas; existe boolean; aprovado boolean;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_venda->>'transacao',0));
 IF p_evento_id IS NOT NULL AND EXISTS(SELECT 1 FROM hotmart_registos WHERE evento_id=p_evento_id AND resultado='ok') THEN RETURN false; END IF;
 SELECT * INTO anterior FROM vendas WHERE transacao=p_venda->>'transacao' FOR UPDATE; existe:=FOUND;
 IF existe AND anterior.hotmart_evento_em IS NOT NULL AND anterior.hotmart_evento_em >= p_evento_em THEN RETURN false; END IF;
 IF existe THEN
  nova:=jsonb_populate_record(anterior,p_venda);
  nova.mes:=anterior.mes; nova.data_venda:=anterior.data_venda;
  IF anterior.dados_csv THEN nova.afiliado:=anterior.afiliado; nova.taxa_cambio_real:=anterior.taxa_cambio_real; nova.taxa_cambio_recebido:=anterior.taxa_cambio_recebido; END IF;
  IF coalesce(nova.afiliado,'')='' THEN nova.afiliado:=anterior.afiliado; END IF;
  IF coalesce(nova.origem_checkout,'')='' THEN nova.origem_checkout:=anterior.origem_checkout; END IF;
  IF coalesce(nova.produto,'')='' THEN nova.produto:=anterior.produto; END IF;
  IF coalesce(nova.nome,'')='' THEN nova.nome:=anterior.nome; END IF;
  IF coalesce(nova.email,'')='' THEN nova.email:=anterior.email; END IF;
  SELECT estado='aprovado' INTO aprovado FROM meses WHERE id=anterior.mes;
  IF aprovado AND nova.status IN ('Reembolsado','Chargeback','Cancelado','Protestado') AND anterior.status IS DISTINCT FROM nova.status THEN
   INSERT INTO hotmart_estornos(transacao,mes_original,mes,estado) VALUES(nova.transacao,anterior.mes,to_char(now() AT TIME ZONE 'America/Sao_Paulo','YYYY-MM'),nova.status) ON CONFLICT DO NOTHING;
  END IF;
  UPDATE vendas SET produto=nova.produto,afiliado=nova.afiliado,moeda=nova.moeda,preco_produto=nova.preco_produto,numero_parcelas=nova.numero_parcelas,recorrencia=nova.recorrencia,status=nova.status,nome=nova.nome,email=nova.email,origem_checkout=nova.origem_checkout,taxa_cambio_real=nova.taxa_cambio_real,taxa_cambio_recebido=nova.taxa_cambio_recebido,hotmart_evento_em=p_evento_em WHERE transacao=nova.transacao;
 ELSE
  INSERT INTO vendas(transacao,mes,produto,afiliado,moeda,preco_produto,numero_parcelas,recorrencia,data_venda,status,nome,email,origem_checkout,taxa_cambio_real,taxa_cambio_recebido,dados_csv,hotmart_evento_em)
  VALUES(p_venda->>'transacao',p_venda->>'mes',coalesce(p_venda->>'produto',''),coalesce(p_venda->>'afiliado',''),coalesce(p_venda->>'moeda','BRL'),coalesce((p_venda->>'preco_produto')::numeric,0),coalesce((p_venda->>'numero_parcelas')::int,1),(p_venda->>'recorrencia')::int,(p_venda->>'data_venda')::timestamp,p_venda->>'status',coalesce(p_venda->>'nome',''),coalesce(p_venda->>'email',''),coalesce(p_venda->>'origem_checkout',''),coalesce((p_venda->>'taxa_cambio_real')::numeric,1),coalesce((p_venda->>'taxa_cambio_recebido')::numeric,1),false,p_evento_em);
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.receber_venda_hotmart(jsonb,timestamptz,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.receber_venda_hotmart(jsonb,timestamptz,text) TO service_role;
CREATE FUNCTION public.validar_publicacao_mes() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.estado <> 'aprovado' THEN NEW.publicado_em:=NULL; END IF;
 IF NEW.publicado_em IS DISTINCT FROM OLD.publicado_em AND NEW.publicado_em IS NOT NULL THEN
  IF NEW.estado <> 'aprovado' OR NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Só a equipa de gestão pode publicar um mês aprovado'; END IF;
  IF EXISTS(SELECT 1 FROM hotmart_estornos WHERE mes=NEW.id AND NOT resolvido) THEN RAISE EXCEPTION 'Há estornos por tratar'; END IF;
  NEW.publicado_em:=now();
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validar_publicacao BEFORE UPDATE ON public.meses FOR EACH ROW EXECUTE FUNCTION public.validar_publicacao_mes();
CREATE OR REPLACE FUNCTION public.validar_publicacao_mes() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF NEW.publicado_em IS DISTINCT FROM OLD.publicado_em AND NEW.publicado_em IS NOT NULL THEN
  IF NEW.estado <> 'aprovado' OR NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Só a equipa de gestão pode publicar um mês aprovado'; END IF;
  IF EXISTS(SELECT 1 FROM hotmart_estornos WHERE mes=NEW.id AND NOT resolvido) THEN RAISE EXCEPTION 'Há estornos por tratar'; END IF;
  NEW.publicado_em:=now();
 END IF;
 IF NEW.estado <> 'aprovado' THEN NEW.publicado_em:=NULL; END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION public.invalidar_publicacao() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 UPDATE meses SET publicado_em=NULL WHERE id=NEW.mes AND publicado_em IS NOT NULL;
 IF TG_OP='UPDATE' AND OLD.mes IS DISTINCT FROM NEW.mes THEN UPDATE meses SET publicado_em=NULL WHERE id=OLD.mes AND publicado_em IS NOT NULL; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER vendas_invalidam_publicacao AFTER INSERT OR UPDATE ON public.vendas FOR EACH ROW EXECUTE FUNCTION public.invalidar_publicacao();
CREATE TRIGGER wise_invalidam_publicacao AFTER INSERT OR UPDATE ON public.wise FOR EACH ROW EXECUTE FUNCTION public.invalidar_publicacao();
CREATE TRIGGER correcoes_invalidam_publicacao AFTER INSERT OR UPDATE ON public.correcoes FOR EACH ROW EXECUTE FUNCTION public.invalidar_publicacao();
CREATE TRIGGER acertos_invalidam_publicacao AFTER INSERT OR UPDATE ON public.acertos FOR EACH ROW EXECUTE FUNCTION public.invalidar_publicacao();
CREATE TRIGGER giros_invalidam_publicacao AFTER INSERT ON public.giros FOR EACH ROW EXECUTE FUNCTION public.invalidar_publicacao();
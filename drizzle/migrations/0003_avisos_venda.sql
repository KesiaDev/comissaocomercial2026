CREATE OR REPLACE FUNCTION public.pode_avisar(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','aprovador','marketing'))
$$;
REVOKE EXECUTE ON FUNCTION public.pode_avisar(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_avisar(uuid) TO authenticated, service_role;

CREATE TABLE public.avisos_venda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mes text NOT NULL,
  transacao text NOT NULL,
  texto text NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 2000),
  autor uuid,
  autor_nome text NOT NULL DEFAULT '',
  resolvido boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX avisos_venda_mes_idx ON public.avisos_venda (mes, created_at);
CREATE INDEX avisos_venda_transacao_idx ON public.avisos_venda (transacao);

GRANT SELECT, INSERT, UPDATE ON public.avisos_venda TO authenticated;
GRANT ALL ON public.avisos_venda TO service_role;
ALTER TABLE public.avisos_venda ENABLE ROW LEVEL SECURITY;

CREATE POLICY avisos_select ON public.avisos_venda FOR SELECT TO authenticated
  USING ((SELECT public.pode_avisar((SELECT auth.uid()))));
CREATE POLICY avisos_insert ON public.avisos_venda FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.pode_avisar((SELECT auth.uid()))) AND NOT resolvido);
CREATE POLICY avisos_update_staff ON public.avisos_venda FOR UPDATE TO authenticated
  USING ((SELECT public.is_staff((SELECT auth.uid()))))
  WITH CHECK ((SELECT public.is_staff((SELECT auth.uid()))));

CREATE TRIGGER avisos_venda_autor BEFORE INSERT ON public.avisos_venda
  FOR EACH ROW EXECUTE FUNCTION public.set_autor();
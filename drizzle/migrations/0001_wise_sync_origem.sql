ALTER TABLE public.wise ADD COLUMN IF NOT EXISTS origem_chave text;
CREATE UNIQUE INDEX IF NOT EXISTS wise_origem_chave_idx ON public.wise (origem_chave) WHERE origem_chave IS NOT NULL;
ALTER TABLE public.meses ADD COLUMN IF NOT EXISTS wise_sincronizado_em timestamptz;
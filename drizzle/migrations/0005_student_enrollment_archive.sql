ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS matricula_ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS desativado_em timestamptz,
  ADD COLUMN IF NOT EXISTS motivo_desativacao text,
  ADD COLUMN IF NOT EXISTS excluido_em timestamptz;

CREATE INDEX IF NOT EXISTS clientes_matricula_ativa_idx ON public.clientes (matricula_ativa);
CREATE INDEX IF NOT EXISTS clientes_excluido_em_idx ON public.clientes (excluido_em);

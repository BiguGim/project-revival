CREATE TABLE IF NOT EXISTS public.professores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  email text NOT NULL DEFAULT '',
  codigo text NOT NULL DEFAULT '',
  disciplina text NOT NULL,
  turmas text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  endereco text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.professores ADD COLUMN IF NOT EXISTS data_nascimento date;
ALTER TABLE public.professores ADD COLUMN IF NOT EXISTS enderecos jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.professores ADD COLUMN IF NOT EXISTS foto text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS professores_user_nome_idx ON public.professores (user_id, nome);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.professores TO authenticated;
GRANT ALL ON public.professores TO service_role;
ALTER TABLE public.professores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Dono gerencia professores" ON public.professores;
CREATE POLICY "Dono gerencia professores" ON public.professores
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS matricula_ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS desativado_em timestamptz,
  ADD COLUMN IF NOT EXISTS motivo_desativacao text,
  ADD COLUMN IF NOT EXISTS excluido_em timestamptz;
CREATE INDEX IF NOT EXISTS clientes_matricula_ativa_idx ON public.clientes (matricula_ativa);
CREATE INDEX IF NOT EXISTS clientes_excluido_em_idx ON public.clientes (excluido_em);

CREATE OR REPLACE FUNCTION public.claim_migrated_identity() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE verified_email text; source_id uuid; me uuid := auth.uid();
BEGIN
 IF me IS NULL THEN RETURN false; END IF;
 SELECT lower(trim(email)) INTO verified_email FROM auth.users
 WHERE id = me AND email_confirmed_at IS NOT NULL;
 IF verified_email IS NULL THEN RETURN false; END IF;
 SELECT original_user_id INTO source_id FROM public.migration_identities
 WHERE email = verified_email AND (auth_user_id IS NULL OR auth_user_id = me) FOR UPDATE;
 IF source_id IS NULL THEN RETURN false; END IF;
 IF source_id <> me THEN
  UPDATE public.carteiras SET user_id = me WHERE user_id = source_id;
  UPDATE public.pagamentos SET user_id = me WHERE user_id = source_id;
  UPDATE public.recibo_modelos SET user_id = me WHERE user_id = source_id;
  UPDATE public.clientes SET user_id = me WHERE user_id = source_id;
  UPDATE public.servicos SET user_id = me WHERE user_id = source_id;
  UPDATE public.cobrancas SET user_id = me WHERE user_id = source_id;
  UPDATE public.carnes SET user_id = me WHERE user_id = source_id;
  UPDATE public.links_pagamento SET user_id = me WHERE user_id = source_id;
  UPDATE public.colegios SET user_id = me WHERE user_id = source_id;
  UPDATE public.turmas SET user_id = me WHERE user_id = source_id;
  UPDATE public.diario_config SET user_id = me WHERE user_id = source_id;
  UPDATE public.diarios SET user_id = me WHERE user_id = source_id;
  UPDATE public.materias SET user_id = me WHERE user_id = source_id;
  UPDATE public.fichas_pedagogicas SET user_id = me WHERE user_id = source_id;
  UPDATE public.registros_estudos SET user_id = me WHERE user_id = source_id;
  UPDATE public.pagadores SET user_id = me WHERE user_id = source_id;
  UPDATE public.empresas SET user_id = me WHERE user_id = source_id;
  UPDATE public.cobrancas_enviadas SET user_id = me WHERE user_id = source_id;
  UPDATE public.contrato_modelos SET user_id = me WHERE user_id = source_id;
  UPDATE public.notas_alunos SET user_id = me WHERE user_id = source_id;
  UPDATE public.despesas SET user_id = me WHERE user_id = source_id;
  UPDATE public.professores SET user_id = me WHERE user_id = source_id;
 END IF;
 UPDATE public.migration_identities SET auth_user_id = me, linked_at = now() WHERE original_user_id = source_id;
 RETURN true;
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_migrated_identity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_migrated_identity() TO authenticated, service_role;
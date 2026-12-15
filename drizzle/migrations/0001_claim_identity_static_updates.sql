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
 END IF;
 UPDATE public.migration_identities SET auth_user_id = me, linked_at = now() WHERE original_user_id = source_id;
 RETURN true;
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_migrated_identity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_migrated_identity() TO authenticated, service_role;
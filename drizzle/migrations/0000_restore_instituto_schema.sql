CREATE TABLE public.pagamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cliente text NOT NULL,
  aluno text NOT NULL DEFAULT '',
  valor numeric(12,2) NOT NULL,
  tipo text NOT NULL DEFAULT 'pix',
  data date NOT NULL DEFAULT current_date,
  obs text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pago',
  anexos jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pagamentos TO authenticated;
GRANT ALL ON public.pagamentos TO service_role;
ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own pagamentos" ON public.pagamentos FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX pagamentos_user_data ON public.pagamentos (user_id, data desc);

CREATE TABLE public.recibo_modelos (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  texto text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recibo_modelos TO authenticated;
GRANT ALL ON public.recibo_modelos TO service_role;
ALTER TABLE public.recibo_modelos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own modelo" ON public.recibo_modelos FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "own comprovantes read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'comprovantes' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "own comprovantes insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'comprovantes' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "own comprovantes delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'comprovantes' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Dono gerencia fotos" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'fotos-alunos' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'fotos-alunos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Dono gerencia logos" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'logos' AND (storage.foldername(name))[1] = (select auth.uid())::text);

CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  perfil text NOT NULL DEFAULT 'fisica' CHECK (perfil IN ('fisica','juridica')),
  documento text NOT NULL DEFAULT '',
  nome text NOT NULL,
  responsavel text NOT NULL DEFAULT '',
  foto text NOT NULL DEFAULT '',
  turma text NOT NULL DEFAULT '',
  ano_letivo text NOT NULL DEFAULT '',
  colegio text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  email_secundario text NOT NULL DEFAULT '',
  sem_email boolean NOT NULL DEFAULT false,
  telefone text NOT NULL DEFAULT '',
  celular text NOT NULL DEFAULT '',
  celulares jsonb NOT NULL DEFAULT '[]'::jsonb,
  enderecos jsonb NOT NULL DEFAULT '[]'::jsonb,
  mensalidade jsonb,
  data_nascimento date,
  data_matricula date DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX clientes_user_nome ON public.clientes (user_id, nome);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clientes TO authenticated;
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia clientes" ON public.clientes FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.servicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  valor numeric(12,2) NOT NULL DEFAULT 0,
  valor_fixo boolean NOT NULL DEFAULT false,
  disponivel boolean NOT NULL DEFAULT true,
  codigo_nbs text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX servicos_user_created ON public.servicos (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos TO authenticated;
GRANT ALL ON public.servicos TO service_role;
ALTER TABLE public.servicos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia servicos" ON public.servicos FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.cobrancas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  clientes jsonb NOT NULL DEFAULT '[]'::jsonb,
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  valor numeric(12,2) NOT NULL DEFAULT 0,
  metodos text[] NOT NULL DEFAULT '{}',
  vencimento date NOT NULL,
  regua text NOT NULL DEFAULT 'PADRÃO',
  avancado jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'aberta',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cobrancas_user_vencimento ON public.cobrancas (user_id, vencimento DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cobrancas TO authenticated;
GRANT ALL ON public.cobrancas TO service_role;
ALTER TABLE public.cobrancas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia cobrancas" ON public.cobrancas FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.carnes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  referencia text NOT NULL DEFAULT '',
  clientes jsonb NOT NULL DEFAULT '[]'::jsonb,
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  primeiro_vencimento date NOT NULL,
  parcelas integer NOT NULL DEFAULT 1,
  modo text NOT NULL DEFAULT 'total',
  valor_total numeric(12,2) NOT NULL DEFAULT 0,
  regua text NOT NULL DEFAULT 'PADRÃO',
  avancado jsonb NOT NULL DEFAULT '{}'::jsonb,
  pagas integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ativa',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX carnes_user_created ON public.carnes (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.carnes TO authenticated;
GRANT ALL ON public.carnes TO service_role;
ALTER TABLE public.carnes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia carnes" ON public.carnes FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.links_pagamento (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'avulsa',
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  valor_total numeric(12,2) NOT NULL DEFAULT 0,
  expira boolean NOT NULL DEFAULT false,
  validade date,
  regua text NOT NULL DEFAULT 'PADRÃO',
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX links_user_created ON public.links_pagamento (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.links_pagamento TO authenticated;
GRANT ALL ON public.links_pagamento TO service_role;
ALTER TABLE public.links_pagamento ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia links" ON public.links_pagamento FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE TABLE public.colegios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  rede text NOT NULL DEFAULT 'particular',
  cnpj text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  contato text NOT NULL DEFAULT '',
  cep text NOT NULL DEFAULT '',
  endereco text NOT NULL DEFAULT '',
  numero text NOT NULL DEFAULT '',
  complemento text NOT NULL DEFAULT '',
  bairro text NOT NULL DEFAULT '',
  cidade text NOT NULL DEFAULT '',
  estado text NOT NULL DEFAULT '',
  observacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX colegios_user_id_idx ON public.colegios (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.colegios TO authenticated;
GRANT ALL ON public.colegios TO service_role;
ALTER TABLE public.colegios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia colegios" ON public.colegios FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.turmas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  rotulo text NOT NULL,
  nome text NOT NULL DEFAULT '',
  inicio text NOT NULL,
  fim text NOT NULL,
  dias text[] NOT NULL DEFAULT '{}'::text[],
  vagas integer,
  professor text NOT NULL DEFAULT '',
  professores text[] NOT NULL DEFAULT '{}'::text[],
  sala text NOT NULL DEFAULT '',
  observacoes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, rotulo)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.turmas TO authenticated;
GRANT ALL ON public.turmas TO service_role;
ALTER TABLE public.turmas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia turmas" ON public.turmas FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.diario_config (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  titulo text NOT NULL DEFAULT 'Reforço Escolar Passo a Passo',
  logo text NOT NULL DEFAULT '',
  mostrar_professores boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diario_config TO authenticated;
GRANT ALL ON public.diario_config TO service_role;
ALTER TABLE public.diario_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia diario_config" ON public.diario_config FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.diarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  turma text NOT NULL,
  mes text NOT NULL,
  sextas_ativas integer[] NOT NULL DEFAULT '{}'::integer[],
  faltas jsonb NOT NULL DEFAULT '{}'::jsonb,
  professores text[] NOT NULL DEFAULT '{}'::text[],
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, turma, mes)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diarios TO authenticated;
GRANT ALL ON public.diarios TO service_role;
ALTER TABLE public.diarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia diarios" ON public.diarios FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.materias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, nome)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.materias TO authenticated;
GRANT ALL ON public.materias TO service_role;
ALTER TABLE public.materias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia materias" ON public.materias FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.fichas_pedagogicas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  mes text NOT NULL,
  dificuldades text[] NOT NULL DEFAULT '{}',
  facilidades text[] NOT NULL DEFAULT '{}',
  desenvolvimento text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, cliente_id, mes)
);
CREATE INDEX fichas_cliente_idx ON public.fichas_pedagogicas (cliente_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichas_pedagogicas TO authenticated;
GRANT ALL ON public.fichas_pedagogicas TO service_role;
ALTER TABLE public.fichas_pedagogicas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia fichas pedagogicas" ON public.fichas_pedagogicas FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.registros_estudos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  materia_id uuid NOT NULL REFERENCES public.materias(id),
  data date NOT NULL DEFAULT CURRENT_DATE,
  assunto text NOT NULL DEFAULT '',
  descricao text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX registros_estudos_aluno_data ON public.registros_estudos (user_id, cliente_id, data DESC);
CREATE INDEX registros_estudos_cliente_idx ON public.registros_estudos (cliente_id);
CREATE INDEX registros_estudos_materia_idx ON public.registros_estudos (materia_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.registros_estudos TO authenticated;
GRANT ALL ON public.registros_estudos TO service_role;
ALTER TABLE public.registros_estudos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia registros estudos" ON public.registros_estudos FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);



CREATE TABLE public.carteiras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, nome)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.carteiras TO authenticated;
GRANT ALL ON public.carteiras TO service_role;
ALTER TABLE public.carteiras ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia carteiras" ON public.carteiras FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER TABLE public.pagamentos ADD COLUMN carteira_id uuid REFERENCES public.carteiras(id);
CREATE INDEX pagamentos_carteira_idx ON public.pagamentos (carteira_id);



CREATE OR REPLACE FUNCTION public.validar_carteira_pagamento()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF NEW.carteira_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.carteiras c
    WHERE c.id = NEW.carteira_id AND c.user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'A carteira deve pertencer ao dono do pagamento.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validar_carteira_antes_de_salvar_pagamento
BEFORE INSERT OR UPDATE OF carteira_id, user_id ON public.pagamentos
FOR EACH ROW EXECUTE FUNCTION public.validar_carteira_pagamento();

ALTER TABLE public.pagamentos ADD COLUMN dados_pix jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.pagamentos ADD CONSTRAINT pagamentos_dados_pix_objeto CHECK (jsonb_typeof(dados_pix) = 'object');

CREATE TABLE public.pagadores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  nome text NOT NULL,
  parentesco text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, cliente_id, nome)
);
CREATE INDEX pagadores_user_nome ON public.pagadores (user_id, nome);
CREATE INDEX pagadores_cliente_idx ON public.pagadores (cliente_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pagadores TO authenticated;
GRANT ALL ON public.pagadores TO service_role;
ALTER TABLE public.pagadores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia pagadores" ON public.pagadores FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.empresas (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  logo text NOT NULL DEFAULT '',
  cnpj text NOT NULL DEFAULT '',
  razao_social text NOT NULL DEFAULT '',
  nome_fantasia text NOT NULL DEFAULT '',
  telefone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  site text NOT NULL DEFAULT '',
  cep text NOT NULL DEFAULT '',
  endereco text NOT NULL DEFAULT '',
  numero text NOT NULL DEFAULT '',
  complemento text NOT NULL DEFAULT '',
  bairro text NOT NULL DEFAULT '',
  cidade text NOT NULL DEFAULT '',
  estado text NOT NULL DEFAULT '',
  observacoes text NOT NULL DEFAULT '',
  chave_pix text NOT NULL DEFAULT '',
  cobrar_de_novo_dias integer NOT NULL DEFAULT 7,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.empresas TO authenticated;
GRANT ALL ON public.empresas TO service_role;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia empresa" ON public.empresas FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.cobrancas_enviadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  chave text NOT NULL,
  aluno text NOT NULL DEFAULT '',
  referencia text NOT NULL DEFAULT '',
  vencimento date,
  valor numeric NOT NULL DEFAULT 0,
  numero text NOT NULL DEFAULT '',
  origem text NOT NULL DEFAULT '',
  enviada_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cobrancas_enviadas TO authenticated;
GRANT ALL ON public.cobrancas_enviadas TO service_role;
ALTER TABLE public.cobrancas_enviadas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dono gerencia cobrancas enviadas" ON public.cobrancas_enviadas
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX cobrancas_enviadas_dono_chave ON public.cobrancas_enviadas (user_id, chave, enviada_em DESC);

CREATE TABLE public.contrato_modelos (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  texto text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contrato_modelos TO authenticated;
GRANT ALL ON public.contrato_modelos TO service_role;
ALTER TABLE public.contrato_modelos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia modelo de contrato" ON public.contrato_modelos FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.notas_alunos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  dados jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, cliente_id, ano)
);
CREATE INDEX notas_alunos_cliente_idx ON public.notas_alunos (cliente_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notas_alunos TO authenticated;
GRANT ALL ON public.notas_alunos TO service_role;
ALTER TABLE public.notas_alunos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia notas dos alunos" ON public.notas_alunos FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.despesas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  data date NOT NULL DEFAULT CURRENT_DATE,
  categoria text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX despesas_user_data_idx ON public.despesas (user_id, data);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.despesas TO authenticated;
GRANT ALL ON public.despesas TO service_role;
ALTER TABLE public.despesas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono gerencia despesas" ON public.despesas FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

ALTER TABLE public.clientes ADD COLUMN genero text NOT NULL DEFAULT '';
ALTER TABLE public.clientes ADD CONSTRAINT clientes_genero_check CHECK (genero IN ('', 'masculino', 'feminino', 'outro'));

CREATE OR REPLACE FUNCTION public.preserve_class_history() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.rotulo IS DISTINCT FROM NEW.rotulo THEN
    UPDATE public.clientes SET turma = NEW.rotulo WHERE user_id = NEW.user_id AND turma = OLD.rotulo;
    UPDATE public.diarios SET turma = NEW.rotulo WHERE user_id = NEW.user_id AND turma = OLD.rotulo;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER preserve_class_history AFTER UPDATE OF rotulo ON public.turmas
FOR EACH ROW EXECUTE FUNCTION public.preserve_class_history();


CREATE TABLE public.migration_identities (
 original_user_id uuid PRIMARY KEY,
 email text NOT NULL CHECK (email = lower(trim(email)) AND email <> ''),
 auth_user_id uuid UNIQUE,
 linked_at timestamptz,
 UNIQUE(email)
);
GRANT ALL ON public.migration_identities TO service_role;
REVOKE ALL ON public.migration_identities FROM anon, authenticated, PUBLIC;
ALTER TABLE public.migration_identities ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.claim_migrated_identity() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE verified_email text; source_id uuid; t text;
BEGIN
 SELECT lower(trim(email)) INTO verified_email FROM auth.users
 WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL;
 IF verified_email IS NULL THEN RETURN false; END IF;
 SELECT original_user_id INTO source_id FROM public.migration_identities
 WHERE email = verified_email AND (auth_user_id IS NULL OR auth_user_id = auth.uid()) FOR UPDATE;
 IF source_id IS NULL THEN RETURN false; END IF;
 IF source_id <> auth.uid() THEN
 FOREACH t IN ARRAY ARRAY['carteiras','pagamentos','recibo_modelos','clientes','servicos','cobrancas','carnes','links_pagamento','colegios','turmas','diario_config','diarios','materias','fichas_pedagogicas','registros_estudos','pagadores','empresas','cobrancas_enviadas','contrato_modelos','notas_alunos','despesas'] LOOP
 EXECUTE format('UPDATE public.%I SET user_id = $1 WHERE user_id = $2',t) USING auth.uid(),source_id;
 END LOOP;
 END IF;
 UPDATE public.migration_identities SET auth_user_id = auth.uid(), linked_at = now() WHERE original_user_id = source_id;
 RETURN true;
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_migrated_identity() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_migrated_identity() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.initialize_school_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.migration_identities WHERE email = lower(trim(NEW.email))) THEN RETURN NEW; END IF;
 INSERT INTO public.materias(user_id,nome) SELECT NEW.id, n FROM unnest(ARRAY['Português','Matemática','Ciências','História','Geografia','Inglês','Redação']) n ON CONFLICT(user_id,nome) DO NOTHING;
 INSERT INTO public.carteiras(user_id,nome) VALUES (NEW.id,'Flaviane'),(NEW.id,'Melck') ON CONFLICT(user_id,nome) DO NOTHING;
 RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.initialize_school_account() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER initialize_school_account AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.initialize_school_account();
CREATE INDEX fichas_user_idx ON public.fichas_pedagogicas(user_id);
CREATE INDEX registros_user_idx ON public.registros_estudos(user_id);
CREATE INDEX notas_user_idx ON public.notas_alunos(user_id);

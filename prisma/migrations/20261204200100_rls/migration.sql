-- Trava do banco (RLS): um cliente nunca enxerga nem altera dados de outro, mesmo se o código
-- esquecer um filtro. Toda consulta do app roda numa transação que avisa o escopo antes
-- (src/server/db.ts): 'tenant' + app.tenant_id, ou 'system' (login, painel da Tresk).
-- Sem escopo, o banco não devolve nada.

CREATE SCHEMA IF NOT EXISTS k2tap;

CREATE OR REPLACE FUNCTION k2tap.escopo_sistema() RETURNS boolean
  LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.scope', true), '') = 'system' $$;

CREATE OR REPLACE FUNCTION k2tap.cliente_atual() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.tenant_id', true), '') $$;

CREATE OR REPLACE FUNCTION k2tap.pode(cliente text) RETURNS boolean
  LANGUAGE sql STABLE AS $$
    SELECT k2tap.escopo_sistema()
        OR (coalesce(current_setting('app.scope', true), '') = 'tenant'
            AND cliente IS NOT NULL
            AND cliente = k2tap.cliente_atual())
  $$;

-- Tabelas com tenant_id: a linha é do cliente dela.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tenant_users', 'profiles', 'links', 'menu_sections', 'menu_items', 'spots', 'waiter_calls', 'tap_events'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY k2tap_cliente ON %I USING (k2tap.pode(tenant_id)) WITH CHECK (k2tap.pode(tenant_id))', t);
  END LOOP;
END $$;

-- Clientes: cada um lê e altera só o próprio cadastro; criar e apagar é da Tresk.
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
CREATE POLICY k2tap_ler ON tenants FOR SELECT USING (k2tap.pode(id));
CREATE POLICY k2tap_alterar ON tenants FOR UPDATE USING (k2tap.pode(id)) WITH CHECK (k2tap.pode(id));
CREATE POLICY k2tap_criar ON tenants FOR INSERT WITH CHECK (k2tap.escopo_sistema());
CREATE POLICY k2tap_apagar ON tenants FOR DELETE USING (k2tap.escopo_sistema());

-- Login, sessões, equipe da Tresk e limite de uso: só no escopo de sistema.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['platform_users', 'sessions', 'rate_limits'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY k2tap_sistema ON %I USING (k2tap.escopo_sistema()) WITH CHECK (k2tap.escopo_sistema())', t);
  END LOOP;
END $$;

-- Toda tabela tem que ter a trava. Se alguma ficou de fora, a migration falha aqui.
DO $$
DECLARE faltando text;
BEGIN
  SELECT string_agg(c.relname, ', ') INTO faltando
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> '_prisma_migrations'
    AND NOT (c.relrowsecurity AND c.relforcerowsecurity);
  IF faltando IS NOT NULL THEN
    RAISE EXCEPTION 'Tabelas sem trava (RLS): %', faltando;
  END IF;
END $$;

-- Usuário do app: k2tap_app, SEM superusuário e SEM BYPASSRLS. O dono do banco (no Neon ele
-- ignora a trava) fica só para migrations, carga inicial e backup.
-- A senha é definida depois com `npm run db:senha-app` (o papel nasce sem login).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'k2tap_app') THEN
    CREATE ROLE k2tap_app NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;
GRANT USAGE ON SCHEMA public, k2tap TO k2tap_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO k2tap_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA k2tap TO k2tap_app;
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON TABLE _prisma_migrations FROM k2tap_app';
  END IF;
END $$;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO k2tap_app;

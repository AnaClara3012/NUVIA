-- NUVIA: acesso administrativo ao catálogo existente public.aromas.
-- Execute no Supabase SQL Editor depois de confirmar que a tabela se chama public.aromas.
-- Nenhuma política existente é removida; políticas RESTRICTIVE protegem as escritas.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.aromas') IS NULL THEN
    RAISE EXCEPTION 'A tabela public.aromas não foi encontrada. Confirme o schema antes de executar esta migração.';
  END IF;
END
$$;

-- A lista de administradores não pode ser escrita pela aplicação cliente.
CREATE TABLE IF NOT EXISTS public.nuvia_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.nuvia_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.nuvia_admins FROM anon, authenticated;
GRANT SELECT ON TABLE public.nuvia_admins TO authenticated;

DROP POLICY IF EXISTS nuvia_admins_read_own_membership ON public.nuvia_admins;
CREATE POLICY nuvia_admins_read_own_membership
  ON public.nuvia_admins
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.nuvia_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.nuvia_admins AS admin_membership
    WHERE admin_membership.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.nuvia_is_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nuvia_is_admin() TO authenticated;

-- Retorna o schema real e a chave primária sem presumir nomes de colunas.
CREATE OR REPLACE FUNCTION public.nuvia_admin_aromas_schema()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  column_data jsonb;
  primary_key_data jsonb;
BEGIN
  IF NOT public.nuvia_is_admin() THEN
    RAISE EXCEPTION 'Acesso administrativo necessário.' USING ERRCODE = '42501';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'name', columns.column_name,
        'dataType', columns.data_type,
        'udtName', columns.udt_name,
        'nullable', columns.is_nullable = 'YES',
        'default', columns.column_default,
        'identity', columns.is_identity = 'YES',
        'generated', columns.is_generated <> 'NEVER'
      ) ORDER BY columns.ordinal_position
    ),
    '[]'::jsonb
  )
  INTO column_data
  FROM information_schema.columns AS columns
  WHERE columns.table_schema = 'public'
    AND columns.table_name = 'aromas';

  SELECT COALESCE(
    jsonb_agg(attribute.attname ORDER BY key_column.ordinality),
    '[]'::jsonb
  )
  INTO primary_key_data
  FROM pg_catalog.pg_index AS index_data
  JOIN pg_catalog.pg_class AS table_data
    ON table_data.oid = index_data.indrelid
  JOIN pg_catalog.pg_namespace AS schema_data
    ON schema_data.oid = table_data.relnamespace
  CROSS JOIN LATERAL unnest(index_data.indkey)
    WITH ORDINALITY AS key_column(attnum, ordinality)
  JOIN pg_catalog.pg_attribute AS attribute
    ON attribute.attrelid = table_data.oid
    AND attribute.attnum = key_column.attnum
  WHERE index_data.indisprimary
    AND key_column.ordinality <= index_data.indnkeyatts
    AND schema_data.nspname = 'public'
    AND table_data.relname = 'aromas';

  RETURN jsonb_build_object('columns', column_data, 'primaryKey', primary_key_data);
END;
$$;

REVOKE ALL ON FUNCTION public.nuvia_admin_aromas_schema() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nuvia_admin_aromas_schema() TO authenticated;

ALTER TABLE public.aromas ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.aromas TO authenticated;
REVOKE TRUNCATE ON TABLE public.aromas FROM PUBLIC, anon, authenticated;

-- Concede acesso às sequências pertencentes somente à tabela aromas, se houver.
DO $$
DECLARE
  sequence_name text;
BEGIN
  FOR sequence_name IN
    SELECT DISTINCT pg_catalog.pg_get_serial_sequence('public.aromas', columns.column_name)
    FROM information_schema.columns AS columns
    WHERE columns.table_schema = 'public'
      AND columns.table_name = 'aromas'
      AND pg_catalog.pg_get_serial_sequence('public.aromas', columns.column_name) IS NOT NULL
  LOOP
    EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO authenticated', sequence_name::regclass);
  END LOOP;
END
$$;

-- Política permissiva necessária para administradores. A leitura concedida por
-- políticas preexistentes permanece intacta para os demais usuários.
DROP POLICY IF EXISTS nuvia_admins_manage_aromas ON public.aromas;
CREATE POLICY nuvia_admins_manage_aromas
  ON public.aromas
  FOR ALL
  TO authenticated
  USING (public.nuvia_is_admin())
  WITH CHECK (public.nuvia_is_admin());

-- Guardas RESTRICTIVE são combinadas com AND às políticas antigas. Assim,
-- nenhuma política permissiva anterior pode autorizar escrita por não-admin.
DROP POLICY IF EXISTS nuvia_admin_guard_aromas_insert ON public.aromas;
CREATE POLICY nuvia_admin_guard_aromas_insert
  ON public.aromas
  AS RESTRICTIVE
  FOR INSERT
  TO PUBLIC
  WITH CHECK (public.nuvia_is_admin());

DROP POLICY IF EXISTS nuvia_admin_guard_aromas_update ON public.aromas;
CREATE POLICY nuvia_admin_guard_aromas_update
  ON public.aromas
  AS RESTRICTIVE
  FOR UPDATE
  TO PUBLIC
  USING (public.nuvia_is_admin())
  WITH CHECK (public.nuvia_is_admin());

DROP POLICY IF EXISTS nuvia_admin_guard_aromas_delete ON public.aromas;
CREATE POLICY nuvia_admin_guard_aromas_delete
  ON public.aromas
  AS RESTRICTIVE
  FOR DELETE
  TO PUBLIC
  USING (public.nuvia_is_admin());

COMMIT;

-- Provisione o primeiro administrador manualmente depois da migração, pelo SQL
-- Editor (substitua pelo e-mail de uma conta já criada no Supabase Auth):
-- INSERT INTO public.nuvia_admins (user_id)
-- SELECT id FROM auth.users WHERE lower(email) = lower('admin@seudominio.com')
-- ON CONFLICT (user_id) DO NOTHING;

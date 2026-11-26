-- NUVIA: perfis de aroma vinculados ao usuário autenticado.
-- Esta migração NÃO cria nem renomeia tabelas/colunas. Inspeciona o schema já existente
-- e aborta com os nomes encontrados se a estrutura não puder ser mapeada com segurança.
-- Execute após o provisionamento do Supabase e revise o resultado da validação.

BEGIN;

DO $$
DECLARE
  profiles_oid regclass := to_regclass('public.aroma_profiles');
  aromas_oid regclass := to_regclass('public.aromas');
  owner_column text;
  name_column text;
  genre_column text;
  aroma_column text;
  intensity_column text;
  aroma_id_column text;
  aroma_id_type text;
  intensity_data_type text;
  profile_pk_count integer;
  aroma_pk_count integer;
  actual_columns text;
  sequence_name text;
BEGIN
  IF profiles_oid IS NULL THEN
    RAISE EXCEPTION 'Tabela public.aroma_profiles não encontrada. A migração não criou uma tabela nova; confirme o schema remoto.';
  END IF;
  IF aromas_oid IS NULL THEN
    RAISE EXCEPTION 'Tabela public.aromas não encontrada. Confirme o schema do catálogo antes de continuar.';
  END IF;

  SELECT string_agg(column_name || ' ' || data_type, ', ' ORDER BY ordinal_position)
  INTO actual_columns
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles';

  SELECT column_name INTO owner_column
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '')
      = ANY (ARRAY['userid', 'usuarioid', 'ownerid', 'createdby', 'useruuid'])
    AND udt_name = 'uuid'
  ORDER BY CASE replace(replace(lower(column_name), '_', ''), '-', '')
    WHEN 'userid' THEN 1 WHEN 'usuarioid' THEN 2 WHEN 'ownerid' THEN 3 WHEN 'createdby' THEN 4 ELSE 5 END
  LIMIT 1;

  SELECT column_name INTO name_column
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '')
      = ANY (ARRAY['name', 'nome', 'profilename', 'nomeperfil', 'title', 'titulo'])
  ORDER BY CASE replace(replace(lower(column_name), '_', ''), '-', '')
    WHEN 'name' THEN 1 WHEN 'nome' THEN 2 WHEN 'profilename' THEN 3 WHEN 'nomeperfil' THEN 4 ELSE 5 END
  LIMIT 1;

  SELECT column_name INTO genre_column
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '')
      = ANY (ARRAY['genre', 'genero', 'contentgenre', 'generoconteudo', 'category', 'categoria'])
  ORDER BY CASE replace(replace(lower(column_name), '_', ''), '-', '')
    WHEN 'genre' THEN 1 WHEN 'genero' THEN 2 WHEN 'contentgenre' THEN 3 WHEN 'generoconteudo' THEN 4 ELSE 5 END
  LIMIT 1;

  SELECT column_name INTO intensity_column
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '')
      = ANY (ARRAY['intensity', 'intensidade', 'intensitypercent', 'intensidadepercentual'])
  ORDER BY CASE replace(replace(lower(column_name), '_', ''), '-', '')
    WHEN 'intensity' THEN 1 WHEN 'intensidade' THEN 2 WHEN 'intensitypercent' THEN 3 ELSE 4 END
  LIMIT 1;

  SELECT data_type INTO intensity_data_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND column_name = intensity_column;

  SELECT attribute.attname INTO aroma_id_column
  FROM pg_catalog.pg_index AS index_data
  JOIN pg_catalog.pg_class AS table_data ON table_data.oid = index_data.indrelid
  JOIN pg_catalog.pg_namespace AS schema_data ON schema_data.oid = table_data.relnamespace
  CROSS JOIN LATERAL unnest(index_data.indkey) WITH ORDINALITY AS key_column(attnum, ordinality)
  JOIN pg_catalog.pg_attribute AS attribute ON attribute.attrelid = table_data.oid AND attribute.attnum = key_column.attnum
  WHERE index_data.indisprimary AND key_column.ordinality = 1
    AND schema_data.nspname = 'public' AND table_data.relname = 'aromas'
  LIMIT 1;

  SELECT index_data.indnkeyatts INTO aroma_pk_count
  FROM pg_catalog.pg_index AS index_data
  WHERE index_data.indisprimary AND index_data.indrelid = aromas_oid
  LIMIT 1;

  SELECT udt_name INTO aroma_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aromas' AND column_name = aroma_id_column;

  -- Prefer a declared FK to the actual catalog PK; if the existing schema has
  -- no FK, accept only an unambiguous conventional reference with matching type.
  SELECT source_attribute.attname, target_attribute.attname
  INTO aroma_column, aroma_id_column
  FROM pg_catalog.pg_constraint AS constraint_data
  JOIN pg_catalog.pg_attribute AS source_attribute
    ON source_attribute.attrelid = constraint_data.conrelid
    AND source_attribute.attnum = constraint_data.conkey[1]
  JOIN pg_catalog.pg_attribute AS target_attribute
    ON target_attribute.attrelid = constraint_data.confrelid
    AND target_attribute.attnum = constraint_data.confkey[1]
  WHERE constraint_data.contype = 'f'
    AND constraint_data.conrelid = profiles_oid
    AND constraint_data.confrelid = aromas_oid
    AND cardinality(constraint_data.conkey) = 1
    AND cardinality(constraint_data.confkey) = 1
    AND target_attribute.attname = aroma_id_column
  ORDER BY constraint_data.oid
  LIMIT 1;

  IF aroma_column IS NULL THEN
    SELECT profile_column.column_name
    INTO aroma_column
    FROM information_schema.columns AS profile_column
    WHERE profile_column.table_schema = 'public'
      AND profile_column.table_name = 'aroma_profiles'
      AND profile_column.udt_name = aroma_id_type
      AND replace(replace(lower(profile_column.column_name), '_', ''), '-', '')
        = ANY (ARRAY['aromaid', 'aroma', 'iddoaroma', 'aromaescolhido'])
    ORDER BY CASE replace(replace(lower(profile_column.column_name), '_', ''), '-', '')
      WHEN 'aromaid' THEN 1 WHEN 'iddoaroma' THEN 2 WHEN 'aromaescolhido' THEN 3 ELSE 4 END
    LIMIT 1;
  END IF;

  SELECT count(*) INTO profile_pk_count
  FROM pg_catalog.pg_index AS index_data
  WHERE index_data.indisprimary AND index_data.indrelid = profiles_oid;

  IF owner_column IS NULL OR name_column IS NULL OR genre_column IS NULL
    OR aroma_column IS NULL OR intensity_column IS NULL OR aroma_id_column IS NULL
    OR profile_pk_count = 0 OR aroma_pk_count <> 1
    OR intensity_data_type NOT IN ('smallint', 'integer', 'bigint', 'numeric', 'real', 'double precision') THEN
    RAISE EXCEPTION 'Schema de public.aroma_profiles não mapeável com segurança. Colunas encontradas: %. Necessários: chave primária; owner UUID (user_id/usuario_id/owner_id/created_by); nome; gênero; referência ao aroma; intensidade; e PK em public.aromas.',
      COALESCE(actual_columns, '(nenhuma)');
  END IF;

  EXECUTE 'ALTER TABLE public.aroma_profiles ENABLE ROW LEVEL SECURITY';
  EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.aroma_profiles TO authenticated';
  EXECUTE 'REVOKE TRUNCATE ON TABLE public.aroma_profiles FROM PUBLIC, anon, authenticated';
  EXECUTE format('CREATE INDEX IF NOT EXISTS nuvia_aroma_profiles_owner_idx ON public.aroma_profiles (%I)', owner_column);
  FOR sequence_name IN
    SELECT DISTINCT pg_catalog.pg_get_serial_sequence('public.aroma_profiles', columns.column_name)
    FROM information_schema.columns AS columns
    WHERE columns.table_schema = 'public'
      AND columns.table_name = 'aroma_profiles'
      AND pg_catalog.pg_get_serial_sequence('public.aroma_profiles', columns.column_name) IS NOT NULL
  LOOP
    EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO authenticated', sequence_name::regclass);
  END LOOP;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = profiles_oid AND conname = 'nuvia_aroma_profiles_intensity_range'
  ) THEN
    EXECUTE format(
      'ALTER TABLE public.aroma_profiles ADD CONSTRAINT nuvia_aroma_profiles_intensity_range CHECK (%I >= 0 AND %I <= 100) NOT VALID',
      intensity_column,
      intensity_column
    );
  END IF;

  -- Perfis só podem selecionar opções que já existem no catálogo.
  EXECUTE 'GRANT SELECT ON TABLE public.aromas TO authenticated';
  EXECUTE 'DROP POLICY IF EXISTS nuvia_authenticated_read_aromas ON public.aromas';
  EXECUTE 'CREATE POLICY nuvia_authenticated_read_aromas ON public.aromas FOR SELECT TO authenticated USING (true)';

  -- As políticas permissivas existentes são mantidas. Guardas RESTRICTIVE por
  -- operação garantem que nenhuma delas permita atingir linhas de outro usuário.
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_select_own ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_select_own ON public.aroma_profiles FOR SELECT TO authenticated USING (%I = (SELECT auth.uid()))', owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_insert_own ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_insert_own ON public.aroma_profiles FOR INSERT TO authenticated WITH CHECK (%I = (SELECT auth.uid()))', owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_update_own ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_update_own ON public.aroma_profiles FOR UPDATE TO authenticated USING (%I = (SELECT auth.uid())) WITH CHECK (%I = (SELECT auth.uid()))', owner_column, owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_delete_own ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_delete_own ON public.aroma_profiles FOR DELETE TO authenticated USING (%I = (SELECT auth.uid()))', owner_column);

  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_guard_select ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_guard_select ON public.aroma_profiles AS RESTRICTIVE FOR SELECT TO PUBLIC USING (auth.uid() IS NOT NULL AND %I = (SELECT auth.uid()))', owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_guard_insert ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_guard_insert ON public.aroma_profiles AS RESTRICTIVE FOR INSERT TO PUBLIC WITH CHECK (auth.uid() IS NOT NULL AND %I = (SELECT auth.uid()))', owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_guard_update ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_guard_update ON public.aroma_profiles AS RESTRICTIVE FOR UPDATE TO PUBLIC USING (auth.uid() IS NOT NULL AND %I = (SELECT auth.uid())) WITH CHECK (auth.uid() IS NOT NULL AND %I = (SELECT auth.uid()))', owner_column, owner_column);
  EXECUTE 'DROP POLICY IF EXISTS nuvia_aroma_profiles_guard_delete ON public.aroma_profiles';
  EXECUTE format('CREATE POLICY nuvia_aroma_profiles_guard_delete ON public.aroma_profiles AS RESTRICTIVE FOR DELETE TO PUBLIC USING (auth.uid() IS NOT NULL AND %I = (SELECT auth.uid()))', owner_column);
END
$$;

-- Schema estritamente necessário para que o cliente use os nomes reais das
-- colunas. Sem acesso à tabela de perfis de outras pessoas.
CREATE OR REPLACE FUNCTION public.nuvia_user_aroma_profiles_schema()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  profile_columns jsonb;
  aroma_columns jsonb;
  profile_pk jsonb;
  aroma_pk jsonb;
  profile_owner text;
  profile_name text;
  profile_genre text;
  profile_aroma text;
  profile_intensity text;
  aroma_reference text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sessão autenticada necessária.' USING ERRCODE = '42501';
  END IF;

  IF to_regclass('public.aroma_profiles') IS NULL OR to_regclass('public.aromas') IS NULL THEN
    RAISE EXCEPTION 'As tabelas public.aroma_profiles e public.aromas devem existir.' USING ERRCODE = '42P01';
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', columns.column_name,
    'dataType', columns.data_type,
    'udtName', columns.udt_name,
    'nullable', columns.is_nullable = 'YES',
    'default', columns.column_default,
    'identity', columns.is_identity = 'YES',
    'generated', columns.is_generated <> 'NEVER'
  ) ORDER BY columns.ordinal_position), '[]'::jsonb)
  INTO profile_columns
  FROM information_schema.columns AS columns
  WHERE columns.table_schema = 'public' AND columns.table_name = 'aroma_profiles';

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', columns.column_name,
    'dataType', columns.data_type,
    'udtName', columns.udt_name,
    'nullable', columns.is_nullable = 'YES',
    'default', columns.column_default,
    'identity', columns.is_identity = 'YES',
    'generated', columns.is_generated <> 'NEVER'
  ) ORDER BY columns.ordinal_position), '[]'::jsonb)
  INTO aroma_columns
  FROM information_schema.columns AS columns
  WHERE columns.table_schema = 'public' AND columns.table_name = 'aromas';

  SELECT COALESCE(jsonb_agg(attribute.attname ORDER BY key_column.ordinality), '[]'::jsonb)
  INTO profile_pk
  FROM pg_catalog.pg_index AS index_data
  JOIN pg_catalog.pg_class AS table_data ON table_data.oid = index_data.indrelid
  JOIN pg_catalog.pg_namespace AS schema_data ON schema_data.oid = table_data.relnamespace
  CROSS JOIN LATERAL unnest(index_data.indkey) WITH ORDINALITY AS key_column(attnum, ordinality)
  JOIN pg_catalog.pg_attribute AS attribute ON attribute.attrelid = table_data.oid AND attribute.attnum = key_column.attnum
  WHERE index_data.indisprimary AND key_column.ordinality <= index_data.indnkeyatts
    AND schema_data.nspname = 'public' AND table_data.relname = 'aroma_profiles';

  SELECT COALESCE(jsonb_agg(attribute.attname ORDER BY key_column.ordinality), '[]'::jsonb)
  INTO aroma_pk
  FROM pg_catalog.pg_index AS index_data
  JOIN pg_catalog.pg_class AS table_data ON table_data.oid = index_data.indrelid
  JOIN pg_catalog.pg_namespace AS schema_data ON schema_data.oid = table_data.relnamespace
  CROSS JOIN LATERAL unnest(index_data.indkey) WITH ORDINALITY AS key_column(attnum, ordinality)
  JOIN pg_catalog.pg_attribute AS attribute ON attribute.attrelid = table_data.oid AND attribute.attnum = key_column.attnum
  WHERE index_data.indisprimary AND key_column.ordinality <= index_data.indnkeyatts
    AND schema_data.nspname = 'public' AND table_data.relname = 'aromas';

  SELECT column_name INTO profile_owner FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '') = ANY (ARRAY['userid','usuarioid','ownerid','createdby','useruuid'])
    AND udt_name = 'uuid' LIMIT 1;
  SELECT column_name INTO profile_name FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '') = ANY (ARRAY['name','nome','profilename','nomeperfil','title','titulo']) LIMIT 1;
  SELECT column_name INTO profile_genre FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '') = ANY (ARRAY['genre','genero','contentgenre','generoconteudo','category','categoria']) LIMIT 1;
  SELECT column_name INTO profile_intensity FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'aroma_profiles'
    AND replace(replace(lower(column_name), '_', ''), '-', '') = ANY (ARRAY['intensity','intensidade','intensitypercent','intensidadepercentual']) LIMIT 1;

  SELECT profile_column.column_name, aroma_column_data.column_name
  INTO profile_aroma, aroma_reference
  FROM information_schema.columns AS profile_column
  JOIN information_schema.columns AS aroma_column_data
    ON aroma_column_data.table_schema = 'public'
    AND aroma_column_data.table_name = 'aromas'
    AND aroma_column_data.column_name = ANY (ARRAY(SELECT jsonb_array_elements_text(aroma_pk)))
  JOIN pg_catalog.pg_constraint AS constraint_data
    ON constraint_data.contype = 'f'
    AND constraint_data.conrelid = to_regclass('public.aroma_profiles')
    AND constraint_data.confrelid = to_regclass('public.aromas')
    AND cardinality(constraint_data.conkey) = 1
    AND cardinality(constraint_data.confkey) = 1
  JOIN pg_catalog.pg_attribute AS source_attribute
    ON source_attribute.attrelid = constraint_data.conrelid
    AND source_attribute.attnum = constraint_data.conkey[1]
    AND source_attribute.attname = profile_column.column_name
  JOIN pg_catalog.pg_attribute AS target_attribute
    ON target_attribute.attrelid = constraint_data.confrelid
    AND target_attribute.attnum = constraint_data.confkey[1]
    AND target_attribute.attname = aroma_column_data.column_name
  WHERE profile_column.table_schema = 'public'
    AND profile_column.table_name = 'aroma_profiles'
  ORDER BY constraint_data.oid
  LIMIT 1;

  IF profile_aroma IS NULL THEN
    SELECT profile_column.column_name, aroma_column_data.column_name
    INTO profile_aroma, aroma_reference
    FROM information_schema.columns AS profile_column
    JOIN information_schema.columns AS aroma_column_data
      ON aroma_column_data.table_schema = 'public'
      AND aroma_column_data.table_name = 'aromas'
      AND aroma_column_data.column_name = ANY (ARRAY(SELECT jsonb_array_elements_text(aroma_pk)))
      AND aroma_column_data.udt_name = profile_column.udt_name
    WHERE profile_column.table_schema = 'public'
      AND profile_column.table_name = 'aroma_profiles'
      AND replace(replace(lower(profile_column.column_name), '_', ''), '-', '')
        = ANY (ARRAY['aromaid','aroma','iddoaroma','aromaescolhido'])
    ORDER BY CASE replace(replace(lower(profile_column.column_name), '_', ''), '-', '')
      WHEN 'aromaid' THEN 1 WHEN 'iddoaroma' THEN 2 WHEN 'aromaescolhido' THEN 3 ELSE 4 END
    LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'profiles', jsonb_build_object('columns', profile_columns, 'primaryKey', profile_pk,
      'fields', jsonb_build_object('userId', profile_owner, 'name', profile_name, 'genre', profile_genre,
        'aromaId', profile_aroma, 'intensity', profile_intensity)),
    'aromas', jsonb_build_object('columns', aroma_columns, 'primaryKey', aroma_pk,
      'fields', jsonb_build_object('id', aroma_reference))
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nuvia_user_aroma_profiles_schema() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nuvia_user_aroma_profiles_schema() TO authenticated;

COMMIT;

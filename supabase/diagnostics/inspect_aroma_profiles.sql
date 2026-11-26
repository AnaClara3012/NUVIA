-- Diagnóstico somente leitura. Execute no Supabase SQL Editor antes da migração.
-- Não retorna dados de usuários; exibe apenas colunas, chaves e políticas RLS.

SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default,
  is_identity,
  is_generated
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('aroma_profiles', 'aromas')
ORDER BY table_name, ordinal_position;

SELECT
  table_name,
  constraint_name,
  constraint_type,
  columns
FROM (
  SELECT
    source_table.relname AS table_name,
    constraint_data.conname AS constraint_name,
    CASE constraint_data.contype
      WHEN 'p' THEN 'PRIMARY KEY'
      WHEN 'f' THEN 'FOREIGN KEY'
      WHEN 'u' THEN 'UNIQUE'
      ELSE constraint_data.contype::text
    END AS constraint_type,
    array_agg(source_attribute.attname ORDER BY source_key.ordinality) AS columns
  FROM pg_catalog.pg_constraint AS constraint_data
  JOIN pg_catalog.pg_class AS source_table ON source_table.oid = constraint_data.conrelid
  JOIN pg_catalog.pg_namespace AS source_schema ON source_schema.oid = source_table.relnamespace
  CROSS JOIN LATERAL unnest(constraint_data.conkey) WITH ORDINALITY AS source_key(attnum, ordinality)
  JOIN pg_catalog.pg_attribute AS source_attribute
    ON source_attribute.attrelid = source_table.oid
    AND source_attribute.attnum = source_key.attnum
  WHERE source_schema.nspname = 'public'
    AND source_table.relname IN ('aroma_profiles', 'aromas')
    AND constraint_data.contype IN ('p', 'f', 'u')
  GROUP BY source_table.relname, constraint_data.conname, constraint_data.contype
) AS table_constraints
ORDER BY table_name, constraint_type, constraint_name;

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('aroma_profiles', 'aromas')
ORDER BY tablename, policyname;

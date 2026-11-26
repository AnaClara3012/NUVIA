import { getSupabaseClient } from './supabaseClient.js'

const PROFILE_ALIASES = {
  userId: ['userid', 'usuarioid', 'ownerid', 'createdby', 'useruuid'],
  name: ['name', 'nome', 'profilename', 'nomeperfil', 'title', 'titulo'],
  genre: ['genre', 'genero', 'contentgenre', 'generoconteudo', 'category', 'categoria'],
  aromaId: ['aromaid', 'id_aroma', 'aroma', 'aromaescolhido'],
  intensity: ['intensity', 'intensidade', 'intensitypercent', 'intensidadepercentual'],
}

const AROMA_ALIASES = {
  id: ['id', 'aromaid', 'id_aroma'],
  name: ['nome', 'name', 'aroma', 'nomearoma', 'titulo', 'title'],
  description: ['descricao', 'description', 'detalhes'],
  ledColor: ['corled', 'coreled', 'ledcolor', 'colorled', 'ledcolour', 'led', 'ledhex', 'ledcolorhex'],
}

function normalizeColumnName(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]/g, '').toLowerCase()
}

function matchColumns(columns, aliases) {
  const normalizedColumns = (columns ?? []).map((column) => ({
    ...column,
    normalizedName: normalizeColumnName(column.name),
  }))
  return Object.fromEntries(Object.entries(aliases).map(([field, names]) => [
    field,
    normalizedColumns.find((column) => names.some((name) => normalizeColumnName(name) === column.normalizedName)) ?? null,
  ]))
}

function schemaFor(supplied, table) {
  const schema = supplied?.[table]
  if (!schema || !Array.isArray(schema.columns)) {
    throw new Error(`O schema de public.${table} não pôde ser consultado. Execute a migração de perfis no Supabase.`)
  }
  return schema
}

export async function inspectAromaProfileSchema() {
  const { data, error } = await getSupabaseClient().rpc('nuvia_user_aroma_profiles_schema')
  if (error) throw error

  const profiles = schemaFor(data, 'profiles')
  const aromas = schemaFor(data, 'aromas')
  const profileFields = matchColumns(profiles.columns, PROFILE_ALIASES)
  const aromaFields = matchColumns(aromas.columns, AROMA_ALIASES)
  const relationColumn = data?.profiles?.fields?.aromaId
  const referenceColumn = data?.aromas?.fields?.id

  if (relationColumn) {
    profileFields.aromaId = profiles.columns.find((column) => column.name === relationColumn) ?? profileFields.aromaId
  }
  if (referenceColumn) {
    aromaFields.id = aromas.columns.find((column) => column.name === referenceColumn) ?? aromaFields.id
  }

  const primaryKey = Array.isArray(profiles.primaryKey) ? profiles.primaryKey : []
  const missing = Object.entries(profileFields)
    .filter(([field, column]) => field !== 'userId' && !column)
    .map(([field]) => field)
  if (!profileFields.userId || profileFields.userId.dataType !== 'uuid') missing.unshift('userId UUID')
  if (!primaryKey.length) missing.push('chave primária')
  if (!aromaFields.id) missing.push('chave primária de aromas')
  if (!aromaFields.name) missing.push('nome do aroma')

  const submittedProfileColumns = new Set([
    ...Object.values(profileFields).filter(Boolean).map((column) => column.name),
  ])
  const unhandledRequiredColumns = profiles.columns.filter((column) =>
    !column.nullable && !column.default && !column.identity && !column.generated
      && !submittedProfileColumns.has(column.name),
  )
  if (unhandledRequiredColumns.length) {
    missing.push(`colunas obrigatórias sem valor no formulário: ${unhandledRequiredColumns.map((column) => column.name).join(', ')}`)
  }

  return {
    profiles,
    aromas,
    profileFields,
    aromaFields,
    primaryKey,
    missing,
  }
}

export async function loadAromaCatalog(schema) {
  const { data, error } = await getSupabaseClient().from('aromas').select('*')
  if (error) throw error
  const { id, name, description, ledColor } = schema.aromaFields

  return (data ?? []).map((row) => ({
    id: row[id.name],
    name: String(row[name.name] ?? ''),
    description: description ? String(row[description.name] ?? '') : '',
    ledColor: ledColor ? String(row[ledColor.name] ?? '') : '',
    row,
  }))
}

export async function loadUserAromaProfiles(schema, userId) {
  const { data, error } = await getSupabaseClient()
    .from('aroma_profiles')
    .select('*')
    .eq(schema.profileFields.userId.name, userId)
  if (error) throw error
  return data ?? []
}

function profilePayload(schema, { name, genre, aromaId, intensity, userId }) {
  const { profileFields } = schema
  return {
    [profileFields.userId.name]: userId,
    [profileFields.name.name]: name.trim(),
    [profileFields.genre.name]: genre,
    [profileFields.aromaId.name]: aromaId,
    [profileFields.intensity.name]: Number(intensity),
  }
}

function scopedQuery(query, schema, userId, profile) {
  const { userId: ownerColumn } = schema.profileFields
  let scoped = query.eq(ownerColumn.name, userId)
  for (const column of schema.primaryKey) scoped = scoped.eq(column, profile[column])
  return scoped
}

export async function createUserAromaProfile(schema, values) {
  const payload = profilePayload(schema, values)
  const { data, error } = await getSupabaseClient()
    .from('aroma_profiles')
    .insert(payload)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function updateUserAromaProfile(schema, values, profile) {
  const payload = profilePayload(schema, values)
  const { data, error } = await scopedQuery(
    getSupabaseClient().from('aroma_profiles').update(payload),
    schema,
    values.userId,
    profile,
  ).select('*').maybeSingle()

  if (error) throw error
  if (!data) throw new Error('O perfil não foi encontrado ou não pertence mais à sua conta.')
  return data
}

export async function deleteUserAromaProfile(schema, userId, profile) {
  const { data, error } = await scopedQuery(
    getSupabaseClient().from('aroma_profiles').delete().select('*'),
    schema,
    userId,
    profile,
  ).maybeSingle()

  if (error) throw error
  if (!data) throw new Error('O perfil não foi encontrado ou não pertence mais à sua conta.')
}

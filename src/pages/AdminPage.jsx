import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, CircleAlert, LoaderCircle, LogIn, Pencil, Plus, Shield, Trash2, Wind, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { getSupabaseClient } from '../lib/supabaseClient.js'
import './Admin.css'

const FIELD_ALIASES = {
  name: ['nome', 'name', 'nomearoma'],
  ledColor: ['coreled', 'ledcolor', 'colorled', 'cordoled', 'ledcolour', 'led', 'ledhex', 'ledcolorhex'],
  description: ['descricao', 'description', 'detalhes', 'observacao', 'observacoes', 'descricaoaroma'],
}

function normalizeColumnName(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]/g, '').toLowerCase()
}

function mapAromaFields(columns = []) {
  const normalizedColumns = columns.map((column) => ({ ...column, normalizedName: normalizeColumnName(column.name) }))
  return Object.fromEntries(Object.entries(FIELD_ALIASES).map(([field, aliases]) => [
    field,
    normalizedColumns.find((column) => aliases.includes(column.normalizedName)) ?? null,
  ]))
}

function friendlyError(error, operation) {
  const code = String(error?.code ?? '')
  const message = String(error?.message ?? '').toLowerCase()
  if (code === '42501' || message.includes('row-level security') || message.includes('permission denied')) {
    return 'O Supabase negou esta operação pelas permissões/RLS. Confira a migração e as políticas do catálogo.'
  }
  if (code === '23505') return 'Já existe um registro com esses dados.'
  if (code === '42P01' || message.includes('schema cache')) {
    return 'A tabela ou a função administrativa não foi encontrada. Execute a migração SQL da NUVIA no Supabase.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Não foi possível conectar ao Supabase. Confira sua conexão e tente novamente.'
  }
  return `Não foi possível ${operation}. Verifique os dados e as permissões do catálogo.`
}

function AdminPage() {
  const { user, loading: authLoading, isConfigured } = useAuth()
  const [access, setAccess] = useState('checking')
  const [accessMessage, setAccessMessage] = useState('')
  const [schema, setSchema] = useState(null)
  const [aromas, setAromas] = useState([])
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', ledColor: '#8954E9', description: '' })
  const [isSaving, setIsSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const columns = schema?.columns ?? []
  const primaryKey = schema?.primaryKey ?? []
  const fields = useMemo(() => mapAromaFields(columns), [columns])
  const canEditCatalog = Boolean(fields.name && fields.ledColor && fields.description && primaryKey.length)
  const mappedColumns = new Set(Object.values(fields).filter(Boolean).map((field) => field.name))
  const unfillableRequiredColumns = columns.filter((column) =>
    !column.nullable && !column.default && !column.identity && !column.generated && !mappedColumns.has(column.name),
  )
  const canCreateCatalog = canEditCatalog && unfillableRequiredColumns.length === 0
  const visibleAromas = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase('pt-BR')
    if (!query || !fields.name) return aromas
    return aromas.filter((aroma) => String(aroma[fields.name.name] ?? '').toLocaleLowerCase('pt-BR').includes(query))
  }, [aromas, filter, fields.name])

  useEffect(() => {
    if (authLoading || !isConfigured || !user) return undefined
    let active = true

    const loadAdminCatalog = async () => {
      setAccess('checking')
      setAccessMessage('')
      const supabase = getSupabaseClient()
      const { data: membership, error: membershipError } = await supabase
        .from('nuvia_admins')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle()

      if (!active) return
      if (membershipError) {
        setAccess('setup-needed')
        setAccessMessage(friendlyError(membershipError, 'validar o acesso administrativo'))
        return
      }
      if (!membership) {
        setAccess('denied')
        return
      }

      setAccess('loading-catalog')
      const { data: schemaData, error: schemaError } = await supabase.rpc('nuvia_admin_aromas_schema')
      if (!active) return
      if (schemaError) {
        setAccess('setup-needed')
        setAccessMessage(friendlyError(schemaError, 'consultar o schema real da tabela aromas'))
        return
      }

      setSchema(schemaData)
      const { data: aromaRows, error: aromasError } = await supabase.from('aromas').select('*')
      if (!active) return
      if (aromasError) {
        setAccess('setup-needed')
        setAccessMessage(friendlyError(aromasError, 'carregar o catálogo'))
        return
      }

      setAromas(aromaRows ?? [])
      setAccess('allowed')
    }

    loadAdminCatalog().catch((error) => {
      if (!active) return
      setAccess('setup-needed')
      setAccessMessage(friendlyError(error, 'carregar a área administrativa'))
    })

    return () => { active = false }
  }, [authLoading, isConfigured, user, refreshKey])

  const resetForm = useCallback(() => {
    setEditing(null)
    setForm({ name: '', ledColor: '#8954E9', description: '' })
    setMessage('')
    setMessageType('')
  }, [])

  const startEditing = (aroma) => {
    setEditing(aroma)
    setForm({
      name: String(aroma[fields.name.name] ?? ''),
      ledColor: String(aroma[fields.ledColor.name] ?? '#8954E9'),
      description: String(aroma[fields.description.name] ?? ''),
    })
    setMessage('')
    setMessageType('')
    document.getElementById('aroma-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canEditCatalog || access !== 'allowed' || (!editing && !canCreateCatalog)) return

    setIsSaving(true)
    setMessage('')
    const payload = {
      [fields.name.name]: form.name.trim(),
      [fields.ledColor.name]: form.ledColor.trim(),
      [fields.description.name]: form.description.trim(),
    }

    try {
      const supabase = getSupabaseClient()
      let result
      if (editing) {
        const filters = Object.fromEntries(primaryKey.map((column) => [column, editing[column]]))
        result = await supabase.from('aromas').update(payload).match(filters)
      } else {
        result = await supabase.from('aromas').insert(payload)
      }

      if (result.error) throw result.error
      setEditing(null)
      setForm({ name: '', ledColor: '#8954E9', description: '' })
      setMessageType('success')
      setMessage(editing ? 'Aroma atualizado com sucesso.' : 'Aroma cadastrado com sucesso.')
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setMessageType('error')
      setMessage(friendlyError(error, editing ? 'atualizar o aroma' : 'cadastrar o aroma'))
    } finally {
      setIsSaving(false)
    }
  }

  const deleteAroma = async (aroma) => {
    if (access !== 'allowed' || !canEditCatalog || !primaryKey.length) return
    const label = fields.name ? String(aroma[fields.name.name] ?? 'este aroma') : 'este aroma'
    if (!window.confirm(`Excluir “${label}” do catálogo? Esta ação não pode ser desfeita.`)) return

    setMessage('')
    try {
      const filters = Object.fromEntries(primaryKey.map((column) => [column, aroma[column]]))
      const { error } = await getSupabaseClient().from('aromas').delete().match(filters)
      if (error) throw error
      setMessageType('success')
      setMessage('Aroma excluído do catálogo.')
      if (editing === aroma) {
        setEditing(null)
        setForm({ name: '', ledColor: '#8954E9', description: '' })
      }
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setMessageType('error')
      setMessage(friendlyError(error, 'excluir o aroma'))
    }
  }

  const renderNotice = (text, kind = 'info') => (
    <div className={`admin-notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span className="admin-notice-icon">{kind === 'success' ? <Check size={17} /> : <CircleAlert size={17} />}</span>
      <span>{text}</span>
    </div>
  )

  const displayName = (aroma) => fields.name ? String(aroma[fields.name.name] ?? 'Sem nome') : 'Registro do catálogo'
  const displayLedColor = (aroma) => fields.ledColor ? String(aroma[fields.ledColor.name] ?? '') : ''
  const displayDescription = (aroma) => fields.description ? String(aroma[fields.description.name] ?? '') : ''
  const rowKey = (aroma, index) => primaryKey.length
    ? primaryKey.map((column) => String(aroma[column])).join(':')
    : `aroma-${index}`

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/" aria-label="Voltar ao dashboard NUVIA">
          <span className="admin-brand-mark"><img src="/icone.png" alt="" /></span>
          <span>NUVIA<span>.</span><small>SINTA ALÉM DA TELA</small></span>
        </Link>
        <p className="admin-sidebar-label">ADMINISTRAÇÃO</p>
        <div className="admin-nav-item active"><Wind size={17} /><span>Catálogo de aromas</span></div>
        <div className="admin-sidebar-bottom"><span className="admin-secure"><Shield size={15} /> Acesso restrito</span><Link to="/" className="admin-back-link"><ArrowLeft size={15} /> Voltar ao dashboard</Link></div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-crumb">NUVIA <ChevronRight size={13} /> ADMINISTRAÇÃO</span><span className="admin-user-email">{user?.email ?? 'Painel administrativo'}</span></div><Link className="admin-top-link" to="/"><ArrowLeft size={15} /> Dashboard</Link></header>

        <div className="admin-content">
          <section className="admin-heading"><div><p className="admin-eyebrow"><span /> PAINEL DE CONTROLE</p><h1>Catálogo de aromas</h1><p>Gerencie os aromas disponíveis para as experiências NUVIA.</p></div><div className="admin-access-pill"><Shield size={14} /> Somente administradores</div></section>

          {!isConfigured && renderNotice('Configure as variáveis do Supabase antes de acessar o catálogo.', 'error')}
          {isConfigured && authLoading && <div className="admin-state-card"><LoaderCircle className="admin-spinner" size={22} /> Verificando sessão...</div>}
          {isConfigured && !authLoading && !user && <div className="admin-state-card"><span className="admin-state-icon"><Shield size={21} /></span><h2>Entre para continuar</h2><p>O catálogo administrativo exige uma sessão autenticada e uma permissão de administrador.</p><Link className="admin-primary-button" to="/login"><LogIn size={16} /> Entrar na NUVIA</Link></div>}
          {isConfigured && user && access === 'checking' && <div className="admin-state-card"><LoaderCircle className="admin-spinner" size={22} /> Verificando permissões administrativas...</div>}
          {isConfigured && user && access === 'loading-catalog' && <div className="admin-state-card"><LoaderCircle className="admin-spinner" size={22} /> Consultando o schema e o catálogo...</div>}
          {isConfigured && user && access === 'denied' && <div className="admin-state-card"><span className="admin-state-icon denied"><Shield size={21} /></span><h2>Acesso restrito</h2><p>Esta conta não está provisionada como administradora. Somente um responsável pelo projeto pode conceder essa permissão no Supabase.</p><Link className="admin-secondary-button" to="/"><ArrowLeft size={15} /> Voltar ao dashboard</Link></div>}
          {isConfigured && user && access === 'setup-needed' && <div className="admin-state-card setup-state"><span className="admin-state-icon warning"><CircleAlert size={21} /></span><h2>Configuração administrativa pendente</h2><p>{accessMessage}</p><p className="admin-setup-detail">Execute a migração SQL fornecida e cadastre a conta administradora manualmente no SQL Editor. As consultas ao catálogo ficam bloqueadas até a validação do acesso.</p></div>}

          {isConfigured && user && access === 'allowed' && (
            <div className="admin-workspace">
              <section className="admin-panel admin-form-panel" id="aroma-form">
                <div className="admin-panel-heading"><div><span className="admin-panel-icon"><Plus size={17} /></span><div><h2>{editing ? 'Editar aroma' : 'Cadastrar aroma'}</h2><p>{editing ? 'Atualize os dados deste item do catálogo.' : 'Adicione um aroma à tabela existente.'}</p></div></div>{editing && <button className="admin-cancel-button" type="button" onClick={resetForm}><X size={15} /> Cancelar</button>}</div>

                {!canEditCatalog && renderNotice(`Não foi possível associar os campos nome, cor do LED, descrição e chave primária à estrutura real. Colunas encontradas: ${columns.map((column) => column.name).join(', ') || 'nenhuma'}. Nenhuma escrita será enviada.`, 'error')}
                {canEditCatalog && unfillableRequiredColumns.length > 0 && renderNotice(`A criação está bloqueada porque estas colunas obrigatórias não são preenchidas pelo formulário: ${unfillableRequiredColumns.map((column) => column.name).join(', ')}. Edição e exclusão continuam disponíveis.`, 'error')}
                {message && renderNotice(message, messageType)}

                <form className="admin-aroma-form" onSubmit={handleSubmit}>
                  <label className="admin-field"><span>Nome do aroma</span><input type="text" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ex.: Lavanda" maxLength={100} required disabled={!canEditCatalog || isSaving} /></label>
                  <label className="admin-field"><span>Cor do LED</span><div className="admin-color-input"><i style={{ backgroundColor: form.ledColor }} /><input type="text" value={form.ledColor} onChange={(event) => setForm((current) => ({ ...current, ledColor: event.target.value }))} placeholder="#8954E9 ou cor" maxLength={60} required disabled={!canEditCatalog || isSaving} /></div></label>
                  <label className="admin-field admin-description-field"><span>Descrição</span><textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Descreva as características deste aroma..." rows={4} maxLength={1000} required disabled={!canEditCatalog || isSaving} /></label>
                  <button className="admin-primary-button admin-submit" type="submit" disabled={(!editing && !canCreateCatalog) || (editing && !canEditCatalog) || isSaving}>{isSaving ? <LoaderCircle className="admin-spinner" size={16} /> : editing ? <Pencil size={15} /> : <Plus size={16} />}{isSaving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar aroma'}</button>
                </form>
                <p className="admin-schema-hint">Campos identificados no schema real: {Object.values(fields).filter(Boolean).map((field) => field.name).join(' · ') || 'aguardando correspondência'}{primaryKey.length > 0 && ` · chave: ${primaryKey.join(', ')}`}</p>
              </section>

              <section className="admin-panel admin-list-panel">
                <div className="admin-list-heading"><div><span className="admin-panel-icon list-icon"><Wind size={17} /></span><div><h2>Aromas cadastrados <span>{aromas.length}</span></h2><p>Registros carregados da tabela public.aromas.</p></div></div><label className="admin-filter"><Wind size={15} /><input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filtrar por nome" /></label></div>

                {aromas.length === 0 ? <div className="admin-empty"><span><Wind size={19} /></span><strong>Nenhum aroma cadastrado</strong><small>O catálogo está vazio no banco de dados.</small></div> : (
                  <div className="admin-aroma-list">
                    {visibleAromas.map((aroma, index) => (
                      <article className="admin-aroma-row" key={rowKey(aroma, index)}>
                        <span className="admin-row-color" style={{ backgroundColor: displayLedColor(aroma) || '#8954E9' }}><Wind size={17} /></span>
                        <div className="admin-row-copy"><strong>{displayName(aroma)}</strong><span>{displayDescription(aroma) || 'Sem descrição'}</span></div>
                        <span className="admin-led-chip"><i style={{ backgroundColor: displayLedColor(aroma) || '#8954E9' }} />{displayLedColor(aroma) || 'Cor não informada'}</span>
                        <div className="admin-row-actions"><button type="button" aria-label={`Editar ${displayName(aroma)}`} title="Editar" disabled={!canEditCatalog} onClick={() => startEditing(aroma)}><Pencil size={15} /></button><button type="button" className="delete-action" aria-label={`Excluir ${displayName(aroma)}`} title="Excluir" disabled={!canEditCatalog} onClick={() => deleteAroma(aroma)}><Trash2 size={15} /></button></div>
                      </article>
                    ))}
                    {visibleAromas.length === 0 && <div className="admin-filter-empty">Nenhum aroma corresponde ao filtro.</div>}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default AdminPage

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, LoaderCircle, Pencil, Plus, Shield, Sparkles, Trash2, TvMinimalPlay, Wind, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import {
  createUserAromaProfile,
  deleteUserAromaProfile,
  inspectAromaProfileSchema,
  loadAromaCatalog,
  loadUserAromaProfiles,
  updateUserAromaProfile,
} from '../lib/aromaProfiles.js'
import './PerfisDeAroma.css'

const genres = [
  'Aventura',
  'Romance',
  'Suspense',
  'Comédia',
  'Documentário',
  'Gastronomia',
  'Natureza',
]

function translateProfileError(error, operation) {
  const code = String(error?.code ?? '')
  const message = String(error?.message ?? '').toLowerCase()
  if (code === '42501' || message.includes('row-level security') || message.includes('permission denied')) {
    return 'O Supabase negou esta operação. Confira se a migração de perfis foi executada e tente novamente.'
  }
  if (code === '23503') return 'O aroma selecionado não está mais disponível no catálogo. Atualize a página e selecione outro.'
  if (code === '23505') return 'Já existe um perfil com esses dados.'
  if (code === '42P01' || code === '42883' || message.includes('schema cache')) {
    return 'A estrutura de perfis não está disponível. Execute a migração SQL de aroma_profiles no Supabase.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Não foi possível conectar ao Supabase. Confira sua conexão e tente novamente.'
  }
  return error?.message || `Não foi possível ${operation}. Verifique a configuração do banco.`
}

function PerfisDeAromaPage() {
  const { user, loading: authLoading, isConfigured } = useAuth()
  const [pageState, setPageState] = useState('loading')
  const [schema, setSchema] = useState(null)
  const [aromas, setAromas] = useState([])
  const [profiles, setProfiles] = useState([])
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [genre, setGenre] = useState('Aventura')
  const [aromaId, setAromaId] = useState('')
  const [intensity, setIntensity] = useState(60)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const profileFields = schema?.profileFields ?? {}
  const hasSchemaGaps = Boolean(schema?.missing?.length)
  const filteredProfiles = useMemo(() => {
    if (!schema || !profileFields.name) return profiles
    const query = filter.trim().toLocaleLowerCase('pt-BR')
    if (!query) return profiles
    return profiles.filter((profile) => String(profile[profileFields.name.name] ?? '').toLocaleLowerCase('pt-BR').includes(query))
  }, [filter, profileFields.name, profiles, schema])

  useEffect(() => {
    if (authLoading) return undefined
    if (!isConfigured || !user) {
      setPageState('ready')
      setSchema(null)
      return undefined
    }

    let active = true
    const loadPageData = async () => {
      setPageState('loading')
      try {
        const inspectedSchema = await inspectAromaProfileSchema()
        if (!active) return
        setSchema(inspectedSchema)
        if (inspectedSchema.missing.length) {
          setPageState('schema-error')
          return
        }

        const [catalogRows, profileRows] = await Promise.all([
          loadAromaCatalog(inspectedSchema),
          loadUserAromaProfiles(inspectedSchema, user.id),
        ])
        if (!active) return
        setAromas(catalogRows)
        setProfiles(profileRows)
        setPageState('ready')
      } catch (error) {
        if (!active) return
        setMessageType('error')
        setMessage(translateProfileError(error, 'carregar os perfis de aroma'))
        setPageState('load-error')
      }
    }

    loadPageData()
    return () => { active = false }
  }, [authLoading, isConfigured, user, refreshKey])

  const clearForm = useCallback(() => {
    setEditing(null)
    setName('')
    setGenre('Aventura')
    setAromaId('')
    setIntensity(60)
  }, [])

  const submitProfile = async (event) => {
    event.preventDefault()
    if (!user || !schema || hasSchemaGaps || isSaving) return

    const trimmedName = name.trim()
    const selectedAroma = aromas.find((aroma) => String(aroma.id) === aromaId)
    if (!trimmedName) {
      setMessageType('error')
      setMessage('Informe um nome para o perfil.')
      return
    }
    if (!genres.includes(genre)) {
      setMessageType('error')
      setMessage('Selecione um gênero disponível.')
      return
    }
    if (!selectedAroma) {
      setMessageType('error')
      setMessage('Selecione um aroma cadastrado no catálogo.')
      return
    }
    if (!Number.isInteger(Number(intensity)) || Number(intensity) < 0 || Number(intensity) > 100) {
      setMessageType('error')
      setMessage('A intensidade deve estar entre 0% e 100%.')
      return
    }

    setIsSaving(true)
    setMessage('')
    try {
      const values = { name: trimmedName, genre, aromaId: selectedAroma.id, intensity: Number(intensity), userId: user.id }
      if (editing) {
        await updateUserAromaProfile(schema, values, editing)
        setMessage('Perfil atualizado com sucesso.')
      } else {
        await createUserAromaProfile(schema, values)
        setMessage('Perfil de aroma criado com sucesso.')
      }
      setMessageType('success')
      clearForm()
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setMessageType('error')
      setMessage(translateProfileError(error, editing ? 'atualizar o perfil' : 'criar o perfil'))
    } finally {
      setIsSaving(false)
    }
  }

  const beginEdit = (profile) => {
    if (!schema) return
    setEditing(profile)
    setName(String(profile[profileFields.name.name] ?? ''))
    setGenre(String(profile[profileFields.genre.name] ?? ''))
    setAromaId(String(profile[profileFields.aromaId.name] ?? ''))
    setIntensity(Number(profile[profileFields.intensity.name] ?? 0))
    setMessage('')
    document.getElementById('profile-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const removeProfile = async (profile) => {
    if (!user || !schema || !window.confirm(`Excluir o perfil “${profile[profileFields.name.name]}”? Esta ação não pode ser desfeita.`)) return
    setMessage('')
    try {
      await deleteUserAromaProfile(schema, user.id, profile)
      if (editing === profile) clearForm()
      setMessageType('success')
      setMessage('Perfil excluído com sucesso.')
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setMessageType('error')
      setMessage(translateProfileError(error, 'excluir o perfil'))
    }
  }

  const findAroma = (profile) => aromas.find((aroma) => String(aroma.id) === String(profile?.[profileFields.aromaId?.name]))
  const getProfileKey = (profile, index) => schema?.primaryKey?.length
    ? schema.primaryKey.map((column) => String(profile[column])).join(':')
    : `profile-${index}`
  const profileOwnerName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email

  return (
    <div className="profiles-shell">
      <aside className="profiles-sidebar">
        <Link className="profiles-brand" to="/" aria-label="Voltar ao dashboard NUVIA"><span className="profiles-brand-mark"><img src="/icone.png" alt="" /></span><span>NUVIA<span>.</span><small>SINTA ALÉM DA TELA</small></span></Link>
        <p className="profiles-sidebar-label">MENU PRINCIPAL</p>
        <Link className="profiles-nav-link" to="/"><TvMinimalPlay size={17} /> Visão geral</Link>
        <Link className="profiles-nav-link active" to="/perfis-de-aroma"><Wind size={17} /> Perfis de aroma</Link>
        <div className="profiles-sidebar-bottom"><div className="profiles-user-card"><span className="profiles-user-avatar">{profileOwnerName?.[0]?.toUpperCase() ?? 'N'}</span><span><strong>{profileOwnerName}</strong><small>Conta autenticada</small></span></div><Link className="profiles-sidebar-back" to="/"><ArrowLeft size={15} /> Voltar ao dashboard</Link></div>
      </aside>

      <main className="profiles-main">
        <header className="profiles-topbar"><div className="profiles-breadcrumb"><span>NUVIA</span><ChevronDown size={13} className="profiles-breadcrumb-chevron" /><strong>Perfis de aroma</strong></div><Link className="profiles-top-link" to="/"><ArrowLeft size={15} /> Dashboard</Link></header>
        <div className="profiles-content">
          <section className="profiles-hero"><div className="profiles-hero-glow" /><div className="profiles-hero-copy"><p className="profiles-eyebrow"><span /> PERSONALIZE SUA IMERSÃO</p><h1>Perfis de aroma<span>.</span></h1><p>Combine gênero, aroma e intensidade para dar um novo sentido às suas histórias.</p></div><div className="profiles-hero-art" aria-hidden="true"><span className="profiles-orbit orbit-a" /><span className="profiles-orbit orbit-b" /><span className="profiles-hero-core"><Wind size={30} /></span><Sparkles className="profiles-hero-sparkle" size={17} /></div><div className="profiles-hero-caption"><Shield size={13} /> Seus perfis são privados e vinculados à sua conta</div></section>

          {!isConfigured && <div className="profiles-state-card"><CircleAlert size={20} /><strong>Supabase não configurado</strong><span>Defina as variáveis de ambiente do projeto para carregar os aromas e seus perfis.</span></div>}
          {isConfigured && (authLoading || pageState === 'loading') && <div className="profiles-state-card"><LoaderCircle className="profiles-spinner" size={21} /><span>{authLoading ? 'Verificando sessão...' : 'Carregando o catálogo e seus perfis...'}</span></div>}
          {isConfigured && !authLoading && !user && <div className="profiles-state-card"><span className="profiles-state-icon"><Shield size={21} /></span><strong>Entre para acessar seus perfis</strong><span>Os perfis de aroma são privados e só ficam disponíveis para o usuário autenticado.</span><Link className="profiles-action-button" to="/login">Entrar na NUVIA <ArrowRight size={15} /></Link></div>}
          {pageState === 'load-error' && message && <div className="profiles-alert error" role="alert"><CircleAlert size={17} />{message}<button type="button" aria-label="Tentar novamente" onClick={() => { setMessage(''); setRefreshKey((current) => current + 1) }}>Tentar novamente</button></div>}
          {pageState === 'schema-error' && schema && <div className="profiles-state-card schema-error"><span className="profiles-state-icon warning"><CircleAlert size={21} /></span><strong>Estrutura de dados não reconhecida</strong><span>A migração verifica o schema sem presumir nomes. Campos ausentes: {schema.missing.join(', ')}.</span><small>Execute e revise supabase/migrations/202611250002_aroma_profiles_rls.sql. Nenhum dado foi criado com valores fictícios.</small></div>}

          {isConfigured && user && pageState === 'ready' && schema && !hasSchemaGaps && (
            <>
              <div className="profiles-workspace">
                <section className="profiles-panel profile-editor" id="profile-editor">
                  <div className="profiles-panel-heading"><span className="profiles-panel-icon"><Plus size={18} /></span><div><h2>{editing ? 'Editar perfil' : 'Criar um perfil'}</h2><p>{editing ? 'Atualize esta combinação pessoal.' : 'Escolha como quer sentir seu próximo conteúdo.'}</p></div>{editing && <button className="profiles-cancel-edit" type="button" onClick={clearForm}><X size={15} /> Cancelar</button>}</div>

                  <form className="profiles-form" onSubmit={submitProfile}>
                    <label className="profiles-field"><span>Nome do perfil</span><input type="text" maxLength={100} placeholder="Ex.: Aventura na floresta" value={name} onChange={(event) => setName(event.target.value)} required disabled={isSaving} /></label>
                    <label className="profiles-field"><span>Gênero do conteúdo</span><span className="profiles-select-wrap"><TvMinimalPlay size={16} /><select value={genre} onChange={(event) => setGenre(event.target.value)} required disabled={isSaving}>{genres.map((item) => <option key={item} value={item}>{item}</option>)}</select><ChevronDown size={15} /></span></label>
                    <label className="profiles-field"><span>Aroma do catálogo</span><span className="profiles-select-wrap"><Wind size={16} /><select value={aromaId} onChange={(event) => setAromaId(event.target.value)} required disabled={isSaving || aromas.length === 0}><option value="" disabled>{aromas.length ? 'Selecione um aroma' : 'Nenhum aroma disponível no catálogo'}</option>{aromas.map((aroma) => <option key={String(aroma.id)} value={String(aroma.id)}>{aroma.name}</option>)}</select><ChevronDown size={15} /></span></label>
                    {aromaId && aromas.find((aroma) => String(aroma.id) === aromaId)?.description && <span className="profiles-aroma-description">{aromas.find((aroma) => String(aroma.id) === aromaId)?.description}</span>}

                    <div className="profiles-intensity-heading"><div><span className="profiles-field-title">Intensidade</span><small>Defina a presença do aroma</small></div><span className="profiles-intensity-value">{intensity}<small>%</small></span></div>
                    <input className="profiles-range" aria-label="Intensidade do aroma" type="range" min="0" max="100" step="1" value={intensity} style={{ '--profiles-range': `${intensity}%` }} onChange={(event) => setIntensity(Number(event.target.value))} disabled={isSaving} />
                    <div className="profiles-range-labels"><span>Suave · 0%</span><span>100% · Intenso</span></div>

                    {message && <div className={`profiles-alert ${messageType}`} role={messageType === 'error' ? 'alert' : 'status'}>{messageType === 'success' ? <Check size={16} /> : <CircleAlert size={16} />}{message}</div>}
                    <button className="profiles-action-button profiles-submit" type="submit" disabled={isSaving || !aromas.length}>{isSaving ? <LoaderCircle className="profiles-spinner" size={16} /> : editing ? <Pencil size={15} /> : <Plus size={16} />}{isSaving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Criar perfil de aroma'}</button>
                  </form>
                  {!aromas.length && <p className="profiles-catalog-empty">Cadastre aromas pelo administrador para habilitar a criação de perfis.</p>}
                </section>

                <section className="profiles-panel profiles-list-panel">
                  <div className="profiles-list-heading"><div><span className="profiles-panel-icon list"><Wind size={18} /></span><div><h2>Seus perfis <span>{profiles.length}</span></h2><p>Salvos na sua conta NUVIA.</p></div></div><label className="profiles-search"><Wind size={15} /><input type="search" placeholder="Buscar perfil" value={filter} onChange={(event) => setFilter(event.target.value)} /></label></div>

                  {profiles.length === 0 ? <div className="profiles-empty"><span><Sparkles size={21} /></span><strong>Seu próximo momento começa aqui</strong><small>Crie um perfil e ele aparecerá nesta lista.</small></div> : filteredProfiles.length === 0 ? <div className="profiles-empty"><span><Wind size={20} /></span><strong>Nenhum perfil encontrado</strong><small>Tente buscar por outro nome.</small></div> : (
                    <div className="profiles-card-grid">
                      {filteredProfiles.map((profile, index) => {
                        const profileAroma = findAroma(profile)
                        const profileName = String(profile[profileFields.name.name] ?? 'Perfil sem nome')
                        const profileGenre = String(profile[profileFields.genre.name] ?? 'Gênero não definido')
                        const profileIntensity = Number(profile[profileFields.intensity.name] ?? 0)
                        return (
                          <article className="saved-profile-card" key={getProfileKey(profile, index)}>
                            <div className="saved-profile-art"><span className="saved-profile-glow" style={{ backgroundColor: profileAroma?.ledColor || '#8954E9' }} /><span className="saved-profile-symbol" style={{ color: profileAroma?.ledColor || '#c5a5ff' }}><Wind size={22} /></span><span className="saved-profile-led"><i style={{ backgroundColor: profileAroma?.ledColor || '#8954E9' }} /> {profileAroma?.ledColor || 'Aroma'}</span></div>
                            <div className="saved-profile-copy"><span className="saved-profile-genre">{profileGenre}</span><h3>{profileName}</h3><div className="saved-profile-aroma"><span>Aroma</span><strong>{profileAroma?.name || 'Aroma não disponível'}</strong></div><div className="saved-profile-intensity"><span>Intensidade</span><strong>{profileIntensity}%</strong></div><div className="saved-profile-meter"><i style={{ width: `${Math.min(100, Math.max(0, profileIntensity))}%` }} /></div><div className="saved-profile-actions"><button type="button" onClick={() => beginEdit(profile)}><Pencil size={14} /> Editar</button><button type="button" className="remove-profile" onClick={() => removeProfile(profile)}><Trash2 size={14} /> Excluir</button></div></div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </section>
              </div>
              <p className="profiles-security-note"><Shield size={13} /> Os dados são consultados e alterados com sua sessão; as políticas RLS limitam as operações à sua conta.</p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default PerfisDeAromaPage

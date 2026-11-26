import { useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Flower2,
  Heart,
  Home,
  Leaf,
  Menu,
  Moon,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  TvMinimalPlay,
  Wind,
  X,
} from 'lucide-react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import AdminPage from './pages/AdminPage.jsx'
import CadastroPage from './pages/CadastroPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PasswordRecoveryPage from './pages/PasswordRecoveryPage.jsx'
import PerfisDeAromaPage from './pages/PerfisDeAromaPage.jsx'
import './App.css'

const exampleProfiles = [
  {
    id: 'calma',
    name: 'Calma de domingo',
    mood: 'Desacelerar',
    note: 'Um convite para respirar mais fundo.',
    colors: 'lavender',
    icon: Moon,
    scent: 'Lavanda · Camomila',
  },
  {
    id: 'foco',
    name: 'Foco leve',
    mood: 'Concentração',
    note: 'Clareza para acompanhar novas ideias.',
    colors: 'mint',
    icon: Leaf,
    scent: 'Alecrim · Cítricos',
  },
  {
    id: 'aconchego',
    name: 'Noite aconchegante',
    mood: 'Aconchego',
    note: 'Uma atmosfera quentinha para relaxar.',
    colors: 'peach',
    icon: Heart,
    scent: 'Baunilha · Cedro',
  },
]

const genres = [
  { name: 'Relaxamento', icon: Moon, color: 'violet' },
  { name: 'Natureza', icon: Flower2, color: 'green' },
  { name: 'Aventura', icon: ArrowDownRight, color: 'blue' },
  { name: 'Romance', icon: Heart, color: 'pink' },
  { name: 'Documentário', icon: TvMinimalPlay, color: 'gold' },
]

const aromas = [
  { name: 'Lavanda', family: 'Floral', color: 'lavender', icon: Flower2 },
  { name: 'Alecrim', family: 'Herbal', color: 'sage', icon: Leaf },
  { name: 'Capim-limão', family: 'Cítrico', color: 'citrus', icon: Wind },
  { name: 'Cedro', family: 'Amadeirado', color: 'wood', icon: Sparkles },
]

const navItems = [
  { label: 'Visão geral', icon: Home, target: 'inicio' },
  { label: 'Perfis de aroma', icon: Wind, target: 'perfis', path: '/perfis-de-aroma' },
  { label: 'Conteúdos', icon: TvMinimalPlay, target: 'generos' },
]

function DashboardPage() {
  const navigate = useNavigate()
  const [activeNav, setActiveNav] = useState('Visão geral')
  const [search, setSearch] = useState('')
  const [intensity, setIntensity] = useState(42)
  const [selectedGenre, setSelectedGenre] = useState('Relaxamento')
  const [selectedAromas, setSelectedAromas] = useState(['Lavanda', 'Alecrim'])
  const [profiles] = useState(exampleProfiles)
  const [selectedProfile, setSelectedProfile] = useState('calma')
  const [notice, setNotice] = useState('')
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)

  const filteredProfiles = useMemo(
    () => profiles.filter((profile) => profile.name.toLowerCase().includes(search.toLowerCase())),
    [profiles, search],
  )

  const toggleAroma = (name) => {
    setSelectedAromas((current) =>
      current.includes(name) ? current.filter((aroma) => aroma !== name) : [...current, name],
    )
  }

  const navigateTo = (item) => {
    if (item.path) {
      navigate(item.path)
      return
    }
    setActiveNav(item.label)
    setIsMobileNavOpen(false)
    document.getElementById(item.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="app-shell" id="inicio">
      <aside className={`sidebar ${isMobileNavOpen ? 'mobile-open' : ''}`}>
        <a className="brand" href="#inicio" aria-label="NUVIA, início" onClick={() => setActiveNav('Visão geral')}>
          <span className="brand-mark"><img src="/icone.png" alt="" /></span>
          <span className="brand-word">NUVIA<span>.</span><small>SINTA ALÉM DA TELA</small></span>
        </a>

        <div className="sidebar-caption">MENU PRINCIPAL</div>
        <nav className="side-nav" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                className={`nav-item ${activeNav === item.label ? 'active' : ''}`}
                key={item.label}
                onClick={() => navigateTo(item)}
                type="button"
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
                {activeNav === item.label && <span className="nav-dot" />}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-caption sidebar-caption-lower">SUA EXPERIÊNCIA</div>
        <button className="nav-item" type="button" onClick={() => setNotice('As configurações do dispositivo estarão disponíveis quando houver integração.') }>
          <Settings2 size={18} strokeWidth={1.8} /><span>Dispositivos</span><span className="nav-badge">0</span>
        </button>
        <button className="nav-item" type="button" onClick={() => setNotice('Central de ajuda: em breve.') }>
          <CircleHelp size={18} strokeWidth={1.8} /><span>Central de ajuda</span>
        </button>

        <div className="sidebar-spacer" />
        <div className="device-card">
          <div className="device-orbit"><Wind size={19} /></div>
          <div><strong>Seu difusor</strong><span>Nenhum dispositivo conectado</span></div>
          <span className="offline-dot" aria-label="Desconectado" />
        </div>
        <div className="sidebar-footer"><span className="status-dot" /> Experiência de demonstração</div>
      </aside>
      {isMobileNavOpen && <button className="mobile-nav-backdrop" type="button" aria-label="Fechar menu" onClick={() => setIsMobileNavOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu icon-button" type="button" aria-label="Abrir menu" aria-expanded={isMobileNavOpen} onClick={() => setIsMobileNavOpen((open) => !open)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>NUVIA</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input aria-label="Buscar perfis" placeholder="Buscar perfis..." value={search} onChange={(event) => setSearch(event.target.value)} />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" type="button" aria-label="Notificações" onClick={() => setNotice('Você está em uma experiência de demonstração.') }><Bell size={19} /><i /></button>
            <Link className="user-menu" to="/login" aria-label="Entrar na sua conta">
              <span className="avatar">N</span><span className="user-copy"><strong>Entrar</strong><small>Acesse sua conta</small></span><ChevronDown size={15} />
            </Link>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div><p className="eyebrow"><span className="eyebrow-line" /> UM NOVO JEITO DE SENTIR</p><h1>Olá, que bom ter você <span>por aqui.</span></h1><p className="welcome-subtitle">Sua próxima experiência começa com uma sensação.</p></div>
            <div className="welcome-date"><span className="date-dot" /> PERFIS DE AROMA <span className="date-divider" /> DEMONSTRAÇÃO</div>
          </section>

          <section className="feature-banner" aria-label="Apresentação da NUVIA">
            <div className="banner-glow banner-glow-one" /><div className="banner-glow banner-glow-two" />
            <div className="banner-copy">
              <div className="banner-kicker"><Sparkles size={14} /> IMERSÃO QUE VAI ALÉM</div>
              <h2>A tela mostra.<br /><span>A NUVIA faz sentir.</span></h2>
              <p>Uma nova camada de presença para suas histórias favoritas — imagem, som e aroma em harmonia.</p>
              <button className="button-primary" type="button" onClick={() => navigateTo(navItems[1])}>Explorar perfis <ArrowRight size={16} /></button>
              <div className="banner-footnote"><span className="banner-sparkle"><Sparkles size={13} /></span> Uma experiência sensorial, no seu ritmo.</div>
            </div>
            <div className="banner-art" aria-hidden="true">
              <div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-ring ring-three" />
              <div className="art-core"><img src="/icone.png" alt="" /></div>
              <span className="art-petal petal-one" /><span className="art-petal petal-two" /><span className="art-petal petal-three" />
              <div className="art-label"><span className="art-label-icon"><Wind size={15} /></span><span><strong>Presença sensorial</strong><small>Imagem · som · aroma</small></span></div>
            </div>
            <div className="banner-index">01 <span>/</span> 03</div>
          </section>

          <section className="section-block profile-section" id="perfis">
            <div className="section-heading">
              <div><div className="section-title-line"><span className="section-icon purple"><Wind size={17} /></span><h2>Perfis de aroma</h2><span className="demo-chip">EXEMPLOS</span></div><p>Combine aromas e atmosferas para cada momento.</p></div>
              <button className="text-button" type="button" onClick={() => navigate('/perfis-de-aroma')}><Plus size={16} /> Criar perfil</button>
            </div>

            {filteredProfiles.length ? <div className="profile-grid">
              {filteredProfiles.map((profile) => {
                const Icon = profile.icon
                const selected = selectedProfile === profile.id
                return (
                  <button className={`profile-card ${profile.colors} ${selected ? 'selected' : ''}`} key={profile.id} type="button" onClick={() => setSelectedProfile(profile.id)}>
                    <span className="card-demo-label">{profile.custom ? 'SEU EXEMPLO' : 'EXEMPLO'}</span>
                    <span className="profile-art"><span className="profile-art-halo" /><span className="profile-art-orb"><Icon size={23} strokeWidth={1.5} /></span><span className="profile-art-scent scent-a" /><span className="profile-art-scent scent-b" /></span>
                    <span className="profile-card-body"><span className="profile-mood">{profile.mood}</span><strong>{profile.name}</strong><span className="profile-note">{profile.note}</span><span className="profile-card-bottom"><span><Wind size={13} /> {profile.scent}</span><span className={`select-check ${selected ? 'checked' : ''}`}>{selected && <Check size={12} />}</span></span></span>
                  </button>
                )
              })}
              <button className="add-profile-card" type="button" onClick={() => navigate('/perfis-de-aroma')}><span className="add-profile-plus"><Plus size={21} /></span><strong>Criar novo perfil</strong><span>Personalize sua atmosfera</span></button>
            </div> : <div className="empty-state"><Search size={18} /><span>Nenhum perfil corresponde à busca.</span></div>}
          </section>

          <section className="section-block genre-section" id="generos">
            <div className="section-heading compact-heading"><div><div className="section-title-line"><span className="section-icon cyan"><TvMinimalPlay size={17} /></span><h2>Explore por sensação</h2></div><p>Atmosferas sugeridas para diferentes gêneros.</p></div><span className="examples-note">Sugestões de exemplo</span></div>
            <div className="genre-grid">
              {genres.map((genre) => {
                const Icon = genre.icon
                return <button className={`genre-card ${genre.color} ${selectedGenre === genre.name ? 'active' : ''}`} key={genre.name} type="button" onClick={() => setSelectedGenre(genre.name)}><span className="genre-icon"><Icon size={19} strokeWidth={1.7} /></span><span><strong>{genre.name}</strong><small>Ver atmosfera</small></span><ArrowRight className="genre-arrow" size={15} /></button>
              })}
            </div>
          </section>

          <section className="scent-control-section" id="aromas">
            <div className="scent-panel">
              <div className="scent-panel-header"><div><div className="section-title-line"><span className="section-icon green"><Leaf size={17} /></span><h2>Aromas para combinar</h2></div><p>Selecione notas para o seu perfil. <span>Catálogo demonstrativo</span></p></div><button className="round-more" type="button" aria-label="Mais sobre os aromas" onClick={() => setNotice('Notas olfativas ilustrativas. A disponibilidade depende do difusor conectado.')}><ArrowRight size={16} /></button></div>
              <div className="aroma-list">
                {aromas.map((aroma) => {
                  const Icon = aroma.icon
                  const checked = selectedAromas.includes(aroma.name)
                  return <button className={`aroma-option ${checked ? 'chosen' : ''}`} key={aroma.name} type="button" aria-pressed={checked} onClick={() => toggleAroma(aroma.name)}><span className={`aroma-swatch ${aroma.color}`}><Icon size={16} /></span><span className="aroma-copy"><strong>{aroma.name}</strong><small>{aroma.family}</small></span><span className={`aroma-check ${checked ? 'checked' : ''}`}>{checked && <Check size={12} />}</span></button>
                })}
              </div>
              <button className="browse-aromas" type="button" onClick={() => setNotice('Mais aromas serão exibidos quando o catálogo estiver integrado.')}>Ver catálogo de aromas <ArrowRight size={14} /></button>
            </div>

            <div className="intensity-panel">
              <div className="intensity-topline"><div><div className="section-title-line"><span className="section-icon violet"><SlidersHorizontal size={17} /></span><h2>Intensidade</h2></div><p>Ajuste a presença do aroma.</p></div><span className="intensity-value">{intensity}<small>%</small></span></div>
              <div className="intensity-visual" aria-hidden="true"><div className="intensity-wave wave-back" /><div className="intensity-wave wave-front" /><div className="intensity-center"><Wind size={22} /></div><span className="intensity-particle particle-one" /><span className="intensity-particle particle-two" /><span className="intensity-particle particle-three" /></div>
              <label className="range-label" htmlFor="intensity-range"><span>Suave</span><span>Intenso</span></label>
              <input id="intensity-range" className="intensity-range" type="range" min="0" max="100" value={intensity} style={{ '--range-progress': `${intensity}%` }} onChange={(event) => setIntensity(Number(event.target.value))} />
              <div className="range-endpoints"><span>0%</span><span>100%</span></div>
              <div className="intensity-footnote"><span><Settings2 size={14} /></span> Controle visual de demonstração — não altera um dispositivo.</div>
            </div>
          </section>

          <footer className="page-footer"><span>NUVIA <i>•</i> SINTA ALÉM DA TELA</span><span><span className="status-dot" /> Protótipo visual</span></footer>
        </div>
      </main>

      {notice && <div className="toast" role="status"><span><Check size={15} /></span>{notice}<button type="button" aria-label="Fechar aviso" onClick={() => setNotice('')}><X size={15} /></button></div>}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/perfis-de-aroma" element={<PerfisDeAromaPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
        <Route path="/recuperar-senha" element={<PasswordRecoveryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App

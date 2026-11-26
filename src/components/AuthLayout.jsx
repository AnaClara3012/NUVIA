import { ArrowRight, Sparkles, Wind } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import './Auth.css'

function AuthLayout({ children, page = 'login' }) {
  const { isConfigured } = useAuth()

  return (
    <main className="auth-screen">
      <div className="auth-backdrop-glow auth-backdrop-glow-a" />
      <div className="auth-backdrop-glow auth-backdrop-glow-b" />
      <section className={`auth-card auth-card-${page}`}>
        <aside className="auth-showcase">
          <Link className="auth-brand" to="/" aria-label="NUVIA, voltar ao início">
            <span className="auth-brand-mark"><img src="/icone.png" alt="" /></span>
            <span className="auth-brand-name">NUVIA<span>.</span><small>SINTA ALÉM DA TELA</small></span>
          </Link>

          <div className="auth-showcase-art" aria-hidden="true">
            <span className="auth-art-orbit auth-orbit-one" />
            <span className="auth-art-orbit auth-orbit-two" />
            <span className="auth-art-orbit auth-orbit-three" />
            <span className="auth-art-glow" />
            <span className="auth-art-core"><img src="/icone.png" alt="" /></span>
            <span className="auth-art-particle particle-a" />
            <span className="auth-art-particle particle-b" />
            <span className="auth-art-particle particle-c" />
            <span className="auth-art-note"><Wind size={15} /><span><strong>Uma experiência imersiva</strong><small>imagem · som · aroma</small></span></span>
          </div>

          <div className="auth-showcase-copy">
            <span className="auth-overline"><Sparkles size={13} /> SINTA CADA HISTÓRIA</span>
            <h2>Um novo sentido<br />para estar <span>presente.</span></h2>
            <p>Prepare-se para viver seus conteúdos favoritos de um jeito que vai além da tela.</p>
          </div>
          <div className="auth-showcase-footer"><span>NUVIA <i>•</i> EXPERIÊNCIA SENSORIAL</span><span>01 <b>/</b> 03</span></div>
        </aside>

        <section className="auth-form-panel">
          <div className="auth-mobile-brand">
            <Link className="auth-brand" to="/" aria-label="NUVIA, voltar ao início">
              <span className="auth-brand-mark"><img src="/icone.png" alt="" /></span>
              <span className="auth-brand-name">NUVIA<span>.</span><small>SINTA ALÉM DA TELA</small></span>
            </Link>
            <Link className="auth-home-link" to="/">Início <ArrowRight size={13} /></Link>
          </div>
          {children}
          <div className="auth-form-footnote"><span className={`auth-footnote-dot ${isConfigured ? '' : 'is-pending'}`} /> {isConfigured ? 'Autenticação conectada ao Supabase' : 'Configure o Supabase para habilitar o acesso'}</div>
        </section>
      </section>
      <p className="auth-copyright">© NUVIA · Sinta além da tela</p>
    </main>
  )
}

export default AuthLayout

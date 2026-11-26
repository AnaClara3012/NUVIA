import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'

function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [message, setMessage] = useState(location.state?.notice ?? '')
  const [messageType, setMessageType] = useState(location.state?.notice ? 'success' : '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setMessageType('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')
    const remember = formData.get('remember') === 'on'

    setIsSubmitting(true)
    try {
      await signIn({ email, password, remember })
      navigate('/', { replace: true })
    } catch (error) {
      setMessageType('error')
      setMessage(error instanceof Error ? error.message : 'Não foi possível entrar. Confira seus dados e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout page="login">
      <header className="auth-heading">
        <p className="auth-eyebrow">SEU ESPAÇO SENSORIAL</p>
        <h1>Bem-vindo de volta</h1>
        <p>Entre para continuar sua experiência NUVIA.</p>
      </header>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">E-mail</label>
          <div className="auth-input-wrap">
            <Mail size={17} aria-hidden="true" />
            <input id="login-email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Senha</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} aria-hidden="true" />
            <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Digite sua senha" required />
            <button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="auth-form-options">
          <label className="auth-remember"><input type="checkbox" name="remember" /> <span>Lembrar de mim</span></label>
          <Link className="auth-text-link auth-forgot-link" to="/recuperar-senha" state={{ email }}>Esqueci minha senha</Link>
        </div>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Entrando...' : 'Entrar'} {!isSubmitting && <ArrowRight size={16} />}
        </button>
        {message && <p className={`auth-form-message ${messageType === 'error' ? 'is-error' : ''}`} role={messageType === 'error' ? 'alert' : 'status'}><ShieldCheck size={15} />{message}</p>}
      </form>

      <p className="auth-switch">Ainda não tem uma conta? <Link className="auth-text-link" to="/cadastro">Criar uma conta</Link></p>
    </AuthLayout>
  )
}

export default LoginPage

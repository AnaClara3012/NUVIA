import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, TvMinimalPlay, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'

function CadastroPage() {
  const navigate = useNavigate()
  const { signUp } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('error')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const confirmation = String(formData.get('confirmPassword') ?? '')
    const tvModel = String(formData.get('tvModel') ?? '')

    if (name.split(/\s+/).length < 2) {
      setMessageType('error')
      setMessage('Informe seu nome e sobrenome para continuar.')
      return
    }

    if (password !== confirmation) {
      setMessageType('error')
      setMessage('As senhas não correspondem. Confira os dois campos e tente novamente.')
      return
    }

    setIsSubmitting(true)
    try {
      const { session } = await signUp({ name, email, password, tvModel })
      if (session) {
        navigate('/', { replace: true })
      } else {
        navigate('/login', {
          state: {
            email,
            notice: 'Cadastro recebido. Confira seu e-mail para confirmar a conta e depois entre na NUVIA.',
          },
        })
      }
    } catch (error) {
      setMessageType('error')
      setMessage(error instanceof Error ? error.message : 'Não foi possível criar sua conta. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout page="register">
      <header className="auth-heading">
        <p className="auth-eyebrow">COMECE SUA EXPERIÊNCIA</p>
        <h1>Crie sua conta</h1>
        <p>Seu próximo momento favorito está a poucos passos.</p>
      </header>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="register-name">Nome completo</label>
          <div className="auth-input-wrap">
            <UserRound size={17} aria-hidden="true" />
            <input id="register-name" name="name" type="text" autoComplete="name" placeholder="Como podemos chamar você?" required />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">E-mail</label>
          <div className="auth-input-wrap">
            <Mail size={17} aria-hidden="true" />
            <input id="register-email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required />
          </div>
        </div>

        <div className="auth-form-two-cols">
          <div className="auth-field">
            <label htmlFor="register-password">Senha</label>
            <div className="auth-input-wrap">
              <LockKeyhole size={16} aria-hidden="true" />
              <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Mínimo de 8 caracteres" minLength={8} required />
              <button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="register-confirm-password">Confirmar senha</label>
            <div className="auth-input-wrap">
              <LockKeyhole size={16} aria-hidden="true" />
              <input id="register-confirm-password" name="confirmPassword" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" placeholder="Repita sua senha" minLength={8} required />
              <button className="auth-password-toggle" type="button" aria-label={showConfirmation ? 'Ocultar confirmação' : 'Mostrar confirmação'} aria-pressed={showConfirmation} onClick={() => setShowConfirmation((visible) => !visible)}>
                {showConfirmation ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-tv">Modelo da TV <span className="auth-optional">OPCIONAL</span></label>
          <div className="auth-input-wrap">
            <TvMinimalPlay size={17} aria-hidden="true" />
            <input id="register-tv" name="tvModel" type="text" autoComplete="off" placeholder="Ex.: modelo da sua TV" />
          </div>
        </div>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Criando conta...' : 'Criar conta'} {!isSubmitting && <ArrowRight size={16} />}
        </button>
        {message && <p className={`auth-form-message ${messageType === 'error' ? 'is-error' : ''}`} role="alert"><ShieldCheck size={15} />{message}</p>}
      </form>

      <p className="auth-switch">Já tenho uma conta? <Link className="auth-text-link" to="/login">Entrar</Link></p>
    </AuthLayout>
  )
}

export default CadastroPage

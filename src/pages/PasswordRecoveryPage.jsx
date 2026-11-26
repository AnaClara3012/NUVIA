import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldAlert } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import AuthLayout from '../components/AuthLayout.jsx'

function getRecoveryCallbackError() {
  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const error = query.get('error') || query.get('error_code') || hash.get('error') || hash.get('error_code')
  if (!error) return ''

  const details = `${error} ${query.get('error_description') ?? ''} ${hash.get('error_description') ?? ''}`.toLowerCase()
  if (details.includes('expired') || details.includes('otp')) {
    return 'Este link de recuperação expirou ou já foi usado. Solicite novas instruções.'
  }
  return 'Não foi possível validar este link. Solicite novas instruções e tente novamente.'
}

function PasswordRecoveryPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { requestPasswordReset, updatePassword, isRecoveryMode, loading } = useAuth()
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [message, setMessage] = useState(getRecoveryCallbackError)
  const [messageType, setMessageType] = useState(() => getRecoveryCallbackError() ? 'error' : '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setMessageType('')
    setIsSubmitting(true)

    try {
      await requestPasswordReset(email)
      setMessageType('success')
      setMessage('Se houver uma conta associada a este e-mail, você receberá instruções para redefinir sua senha. Confira sua caixa de entrada e o spam.')
    } catch (error) {
      setMessageType('error')
      setMessage(error instanceof Error ? error.message : 'Não foi possível enviar as instruções. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdatePassword = async (event) => {
    event.preventDefault()
    setMessage('')

    if (newPassword !== confirmPassword) {
      setMessageType('error')
      setMessage('As senhas não correspondem. Confira os dois campos e tente novamente.')
      return
    }

    setIsSubmitting(true)
    try {
      await updatePassword(newPassword)
      navigate('/login', {
        replace: true,
        state: { notice: 'Senha atualizada. Entre com sua nova senha para continuar.' },
      })
    } catch (error) {
      setMessageType('error')
      setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar a senha. Solicite um novo link.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout page="recovery">
      <div className="recovery-lock-mark" aria-hidden="true"><LockKeyhole size={21} strokeWidth={1.7} /></div>

      {loading ? (
        <div className="recovery-loading" role="status">Verificando o link de recuperação...</div>
      ) : isRecoveryMode ? (
        <>
          <header className="auth-heading recovery-heading">
            <p className="auth-eyebrow">QUASE LÁ</p>
            <h1>Crie uma nova senha</h1>
            <p>Escolha uma senha segura para voltar à sua experiência NUVIA.</p>
          </header>

          <form className="auth-form recovery-form" onSubmit={handleUpdatePassword}>
            <div className="auth-field">
              <label htmlFor="recovery-new-password">Nova senha</label>
              <div className="auth-input-wrap">
                <KeyRound size={17} aria-hidden="true" />
                <input id="recovery-new-password" name="newPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Mínimo de 8 caracteres" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
                <button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="recovery-confirm-password">Confirmar nova senha</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input id="recovery-confirm-password" name="confirmPassword" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" placeholder="Digite a nova senha novamente" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                <button className="auth-password-toggle" type="button" aria-label={showConfirmation ? 'Ocultar confirmação' : 'Mostrar confirmação'} aria-pressed={showConfirmation} onClick={() => setShowConfirmation((visible) => !visible)}>
                  {showConfirmation ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Atualizando...' : 'Salvar nova senha'} {!isSubmitting && <ArrowRight size={16} />}
            </button>
            {message && <p className={`auth-form-message ${messageType === 'error' ? 'is-error' : ''}`} role={messageType === 'error' ? 'alert' : 'status'}><ShieldAlert size={16} />{message}</p>}
          </form>
        </>
      ) : (
        <>
          <header className="auth-heading recovery-heading">
            <p className="auth-eyebrow">VAMOS ENCONTRAR SEU ACESSO</p>
            <h1>Recupere seu acesso</h1>
            <p>Informe o e-mail da sua conta. Enviaremos instruções para criar uma nova senha.</p>
          </header>

          <form className="auth-form recovery-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="recovery-email">E-mail</label>
              <div className="auth-input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </div>
            </div>

            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando...' : 'Enviar instruções'} {!isSubmitting && <ArrowRight size={16} />}
            </button>

            {message && (
              <p className={`auth-form-message ${messageType === 'error' ? 'is-error' : ''}`} role={messageType === 'error' ? 'alert' : 'status'}>
                {messageType === 'error' ? <ShieldAlert size={16} /> : <Check size={16} />}
                {message}
              </p>
            )}
          </form>
        </>
      )}

      <Link className="recovery-back-link" to="/login"><ArrowLeft size={14} /> Voltar para Login</Link>
    </AuthLayout>
  )
}

export default PasswordRecoveryPage

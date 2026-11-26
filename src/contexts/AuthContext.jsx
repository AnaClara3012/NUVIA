import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getSupabaseClient, isSupabaseConfigured, setRememberSession } from '../lib/supabaseClient.js'

const AuthContext = createContext(null)
const RECOVERY_MARKER = 'nuvia.password-recovery.v1'

function translateAuthError(error, fallback) {
  const code = String(error?.code ?? '').toLowerCase()
  const message = String(error?.message ?? '').toLowerCase()

  if (code.includes('invalid_credentials') || message.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Confira os dados e tente novamente.'
  }
  if (code.includes('email_not_confirmed') || message.includes('email not confirmed')) {
    return 'Confirme seu e-mail pelo link enviado antes de entrar.'
  }
  if (code.includes('user_already_exists') || message.includes('already registered') || message.includes('user already exists')) {
    return 'Já existe uma conta com este e-mail. Tente entrar.'
  }
  if (code.includes('signup_disabled') || message.includes('signups not allowed')) {
    return 'O cadastro está desativado neste projeto Supabase. Verifique as configurações de autenticação.'
  }
  if (code.includes('weak_password') || message.includes('password should be at least') || message.includes('password is too short')) {
    return 'A senha é muito curta. Escolha uma senha mais longa.'
  }
  if (message.includes('invalid email') || message.includes('unable to validate email')) {
    return 'Informe um endereço de e-mail válido.'
  }
  if (code.includes('over_email_send_rate_limit') || message.includes('rate limit')) {
    return 'Muitas solicitações em pouco tempo. Aguarde alguns minutos e tente novamente.'
  }
  if (message.includes('expired') || message.includes('invalid token') || message.includes('otp')) {
    return 'Este link expirou ou já foi usado. Solicite uma nova mensagem de recuperação.'
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Não foi possível conectar ao Supabase. Confira sua conexão e tente novamente.'
  }
  return fallback
}

function appRedirectUrl(route) {
  if (typeof window === 'undefined') return undefined
  const basePath = window.location.pathname.replace(/(?:login|cadastro|recuperar-senha)\/?$/, '')
  return `${window.location.origin}${basePath}${route.replace(/^\//, '')}`
}

function isRecoveryCallbackUrl() {
  if (typeof window === 'undefined') return false
  if (!window.location.pathname.endsWith('/recuperar-senha')) return false
  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return query.has('code') || query.get('type') === 'recovery' || hash.get('type') === 'recovery'
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isRecoveryMode, setIsRecoveryMode] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return undefined
    }

    const supabase = getSupabaseClient()
    let mounted = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') {
        window.sessionStorage.setItem(RECOVERY_MARKER, '1')
        setIsRecoveryMode(true)
      }
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (!error) setSession(data.session)
      const recoveryRequested = window.sessionStorage.getItem(RECOVERY_MARKER) === '1' || isRecoveryCallbackUrl()
      setIsRecoveryMode(Boolean(recoveryRequested && data.session))
      setLoading(false)
    }).catch(() => {
      if (mounted) setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback(async ({ name, email, password, tvModel }) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          tv_model: tvModel.trim(),
        },
        emailRedirectTo: appRedirectUrl('/login'),
      },
    })
    if (error) throw new Error(translateAuthError(error, 'Não foi possível criar sua conta. Tente novamente.'))
    if (data.session) setSession(data.session)
    return data
  }, [])

  const signIn = useCallback(async ({ email, password, remember = true }) => {
    const supabase = getSupabaseClient()
    setRememberSession(remember)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw new Error(translateAuthError(error, 'Não foi possível entrar. Confira seus dados e tente novamente.'))
    setSession(data.session)
    return data
  }, [])

  const requestPasswordReset = useCallback(async (email) => {
    const supabase = getSupabaseClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: appRedirectUrl('/recuperar-senha'),
    })
    if (error) throw new Error(translateAuthError(error, 'Não foi possível enviar as instruções de recuperação.'))
  }, [])

  const updatePassword = useCallback(async (password) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(translateAuthError(error, 'Não foi possível atualizar sua senha. Solicite um novo link e tente novamente.'))
    setSession((current) => current ? { ...current, user: data.user } : current)
    window.sessionStorage.removeItem(RECOVERY_MARKER)
    setIsRecoveryMode(false)
    return data
  }, [])

  const value = useMemo(() => ({
    user: session?.user ?? null,
    session,
    loading,
    isRecoveryMode,
    isConfigured: isSupabaseConfigured,
    signUp,
    signIn,
    requestPasswordReset,
    updatePassword,
  }), [session, loading, isRecoveryMode, signUp, signIn, requestPasswordReset, updatePassword])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}

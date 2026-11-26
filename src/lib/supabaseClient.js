import { createClient } from '@supabase/supabase-js'

const env = import.meta.env
const supabaseUrl = env.VITE_SUPABASE_URL?.trim()
const supabaseKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY)?.trim()
const SESSION_KEY = 'nuvia-supabase-session'
let rememberSession = true
let supabaseClient = null
let configurationError = ''

const browserStorage = {
  getItem(key) {
    if (typeof window === 'undefined') return null
    return window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key)
  },
  setItem(key, value) {
    if (typeof window === 'undefined') return
    const preferredStorage = rememberSession ? window.localStorage : window.sessionStorage
    const otherStorage = rememberSession ? window.sessionStorage : window.localStorage
    preferredStorage.setItem(key, value)
    otherStorage.removeItem(key)
  },
  removeItem(key) {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(key)
    window.sessionStorage.removeItem(key)
  },
}

function isServiceRoleKey(key) {
  if (key.startsWith('sb_secret_')) return true

  try {
    const payload = key.split('.')[1]
    if (!payload) return false
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')))
    return decoded.role === 'service_role'
  } catch {
    return false
  }
}

if (!supabaseUrl || !supabaseKey) {
  configurationError = 'Configuração pendente: defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (ou VITE_SUPABASE_ANON_KEY) no ambiente do Vite.'
} else if (isServiceRoleKey(supabaseKey)) {
  configurationError = 'Chave service_role/secret detectada. Remova-a do frontend e configure uma chave anon ou publishable do Supabase.'
} else {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        persistSession: true,
        storage: browserStorage,
        storageKey: SESSION_KEY,
      },
    })
  } catch {
    configurationError = 'Não foi possível inicializar o Supabase. Confira VITE_SUPABASE_URL e a chave pública configurada.'
  }
}

export const isSupabaseConfigured = Boolean(supabaseClient)

export function getSupabaseClient() {
  if (!supabaseClient) throw new Error(configurationError || 'Cliente Supabase indisponível.')
  return supabaseClient
}

export function setRememberSession(remember) {
  rememberSession = Boolean(remember)
}

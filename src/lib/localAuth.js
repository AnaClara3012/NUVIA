const ACCOUNTS_KEY = 'nuvia.local-accounts.v1'
const SESSION_KEY = 'nuvia.local-session.v1'
const ITERATIONS = 160_000
const encoder = new TextEncoder()

function ensureCryptoSupport() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('A autenticação local exige um navegador atualizado em contexto seguro (HTTPS ou localhost).')
  }
}

function readAccounts() {
  try {
    const stored = localStorage.getItem(ACCOUNTS_KEY)
    const accounts = stored ? JSON.parse(stored) : []
    return Array.isArray(accounts) ? accounts : []
  } catch {
    return []
  }
}

function toBase64(bytes) {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
}

async function hashPassword(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const result = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    material,
    256,
  )
  return new Uint8Array(result)
}

function matchesHash(left, right) {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index]
  return difference === 0
}

export async function registerLocalAccount({ name, email, password, tvModel }) {
  ensureCryptoSupport()
  const normalizedEmail = email.trim().toLowerCase()
  const accounts = readAccounts()

  if (accounts.some((account) => account.email === normalizedEmail)) {
    throw new Error('Já existe uma conta local com este e-mail. Tente entrar ou use outro endereço.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const passwordHash = await hashPassword(password, salt)
  const account = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    tvModel: tvModel.trim(),
    salt: toBase64(salt),
    passwordHash: toBase64(passwordHash),
  }

  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]))
  return { name: account.name, email: account.email }
}

export async function loginLocalAccount({ email, password, remember }) {
  ensureCryptoSupport()
  const normalizedEmail = email.trim().toLowerCase()
  const account = readAccounts().find((item) => item.email === normalizedEmail)

  if (!account) throw new Error('Não encontramos uma conta local com esse e-mail. Crie uma conta neste navegador primeiro.')

  const candidateHash = await hashPassword(password, fromBase64(account.salt))
  if (!matchesHash(candidateHash, fromBase64(account.passwordHash))) {
    throw new Error('E-mail ou senha incorretos. Confira os dados e tente novamente.')
  }

  const session = JSON.stringify({ id: account.id, name: account.name, email: account.email })
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
  if (remember) localStorage.setItem(SESSION_KEY, session)
  else sessionStorage.setItem(SESSION_KEY, session)

  return { name: account.name, email: account.email }
}

export async function requestLocalPasswordReset(email) {
  ensureCryptoSupport()
  const normalizedEmail = email.trim().toLowerCase()
  if (!normalizedEmail) throw new Error('Informe um endereço de e-mail válido.')

  const account = readAccounts().find((item) => item.email === normalizedEmail)
  if (!account) throw new Error('Não encontramos uma conta local com esse e-mail. Verifique o endereço ou crie uma conta neste navegador.')

  return { email: account.email }
}

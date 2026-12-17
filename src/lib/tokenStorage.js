
// UBICACIÓN: src/lib/tokenStorage.js

let accessToken = null
let refreshToken = null
let currentUser = null
let expiration = null

const TOKEN_KEY = 'sg_token'
const REFRESH_TOKEN_KEY = 'sg_refresh_token'
const USER_KEY = 'sg_user'
const EXPIRATION_KEY = 'sg_expiration'

export const SESSION_EXPIRED_EVENT = 'sg:session-expired'
export const PERMISSIONS_CHANGED_EVENT = 'sg:permissions-changed'

// Restaurar información desde LocalStorage.
if (typeof window !== 'undefined') {
  try {
    accessToken = localStorage.getItem(TOKEN_KEY)
    refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    expiration = localStorage.getItem(EXPIRATION_KEY)

    const storedUser = localStorage.getItem(USER_KEY)
    currentUser = storedUser ? JSON.parse(storedUser) : null
  } catch {
    accessToken = null
    refreshToken = null
    currentUser = null
    expiration = null

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(EXPIRATION_KEY)
  }
}

// Obtener información almacenada.
export const getAccessToken = () => accessToken

export const getRefreshToken = () => refreshToken

export const getStoredUser = () => currentUser

export const getStoredToken = () => accessToken

export const getExpiration = () => expiration

export const isAccessTokenExpired = () => {
  if (!expiration) return false

  const expiresAt = new Date(expiration).getTime()

  if (!Number.isFinite(expiresAt)) return true

  // Margen de seguridad de 30 segundos.
  return Date.now() >= expiresAt - 30000
}

// Guardar usuario.
export function saveUser(user) {
  currentUser = user || null

  if (typeof window === 'undefined') return

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } else {
    localStorage.removeItem(USER_KEY)
  }
}

// Guardar tokens.
export function saveTokens({
  accessToken: at,
  refreshToken: rt,
  expiracion: exp,
}) {
  if (at !== undefined) accessToken = at || null
  if (rt !== undefined) refreshToken = rt || null
  if (exp !== undefined) expiration = exp || null

  if (typeof window === 'undefined') return

  const updateStorage = (key, value) => {
    if (value) {
      localStorage.setItem(key, value)
    } else {
      localStorage.removeItem(key)
    }
  }

  updateStorage(TOKEN_KEY, accessToken)
  updateStorage(REFRESH_TOKEN_KEY, refreshToken)
  updateStorage(EXPIRATION_KEY, expiration)
}

// Guardar sesión completa del backend.
export function saveSession(session) {
  if (!session) return

  saveTokens(session)

  if (session.usuario) {
    saveUser(session.usuario)
  }
}

// Limpiar sesión.
export function clearSession() {
  accessToken = null
  refreshToken = null
  currentUser = null
  expiration = null

  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(EXPIRATION_KEY)
  }
}

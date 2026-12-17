const TOKEN_KEY = 'resolvex_access_token'
const USER_KEY = 'resolvex_user'

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}

export function saveSession({ accessToken, user }, remember = false) {
  const target = remember ? localStorage : sessionStorage
  const other = remember ? sessionStorage : localStorage
  other.removeItem(TOKEN_KEY)
  other.removeItem(USER_KEY)
  target.setItem(TOKEN_KEY, accessToken)
  target.setItem(USER_KEY, JSON.stringify(user))
}

export function saveUser(user) {
  const target = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage
  target.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(USER_KEY)
}

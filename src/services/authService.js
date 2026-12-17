const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://10.236.241.131:8080/api/v1'
const AUTH_ENDPOINTS = {
  register: import.meta.env.VITE_AUTH_REGISTER_ENDPOINT || '/auth/register',
  login: import.meta.env.VITE_AUTH_LOGIN_ENDPOINT || '/auth/login',
  currentUser: import.meta.env.VITE_AUTH_CURRENT_USER_ENDPOINT || '/auth/me',
}

async function request(endpoint, options) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, options)
  } catch {
    throw new Error('Could not connect to ResolveX. Check that the backend is running.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = response.status === 409
      ? 'An account with this email already exists.'
      : response.status === 401
        ? 'Email or password is incorrect.'
        : data.message || 'Something went wrong. Please try again.'
    const error = new Error(message)
    error.status = response.status
    throw error
  }
  return data
}

export function registerUser({ fullName, email, password }) {
  return request(AUTH_ENDPOINTS.register, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  })
}

export function loginUser({ email, password }) {
  return request(AUTH_ENDPOINTS.login, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
}

export function getCurrentUser(token) {
  return request(AUTH_ENDPOINTS.currentUser, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

import { useEffect } from 'react'
import { getCurrentUser } from '../../../services/authService.js'
import { clearSession, getAccessToken, saveUser } from '../../../services/sessionStorage.js'

function homeForRole(role) {
  if (String(role).toUpperCase() === 'ADMIN') return '/admin/dashboard'
  if (String(role).toUpperCase() === 'SUPPORT_AGENT') return '/agent/dashboard'
  return '/customer/dashboard'
}

export default function useSessionRestore() {
  useEffect(() => {
    const token = getAccessToken()
    if (!token) return

    let active = true
    getCurrentUser(token)
      .then(user => {
        if (!active) return
        const currentUser = user?.user || user?.data?.user || user?.data || user
        saveUser(currentUser)
        window.location.assign(homeForRole(currentUser?.role))
      })
      .catch(() => {
        if (active) clearSession()
      })

    return () => { active = false }
  }, [])
}

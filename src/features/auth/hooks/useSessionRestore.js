import { useEffect } from 'react'
import { getCurrentUser } from '../../../services/authService.js'
import { clearSession, getAccessToken, saveUser } from '../../../services/sessionStorage.js'

export default function useSessionRestore() {
  useEffect(() => {
    const token = getAccessToken()
    if (!token) return

    let active = true
    getCurrentUser(token)
      .then(user => {
        if (!active) return
        saveUser(user)
        window.location.assign('/dashboard')
      })
      .catch(() => {
        if (active) clearSession()
      })

    return () => { active = false }
  }, [])
}

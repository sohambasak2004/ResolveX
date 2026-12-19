import { useEffect, useState } from 'react'
import { getCurrentUser } from '../../../services/authService.js'
import { clearSession, getAccessToken, saveUser } from '../../../services/sessionStorage.js'

export default function useRequireSession() {
  const [state, setState] = useState({ user: null, loading: true, error: '' })

  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      window.location.replace('/login')
      return
    }

    let active = true
    getCurrentUser(token)
      .then(user => {
        if (!active) return
        const currentUser = user?.user || user?.data?.user || user?.data || user
        saveUser(currentUser)
        setState({ user: currentUser, loading: false, error: '' })
      })
      .catch(error => {
        if (!active) return
        if (error.status === 401) {
          clearSession()
          window.location.replace('/login')
          return
        }
        setState({ user: null, loading: false, error: error.message })
      })

    return () => { active = false }
  }, [])

  return state
}

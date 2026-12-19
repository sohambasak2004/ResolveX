import { useState } from 'react'
import AppIcon from '../../../components/auth/AppIcon.jsx'
import AuthLayout from '../../../components/auth/AuthLayout.jsx'
import PasswordField from '../../../components/auth/PasswordField.jsx'
import { loginUser, registerUser } from '../../../services/authService.js'
import { saveSession } from '../../../services/sessionStorage.js'
import { validateAuthForm } from '../../../utils/authValidation.js'
import useSessionRestore from '../hooks/useSessionRestore.js'
import '../../../styles/auth.css'

const emptyForm = { fullName: '', email: '', password: '', confirmPassword: '' }

function getRoleHome(role) {
  const normalized = String(role || 'CUSTOMER').toUpperCase()
  if (normalized === 'ADMIN') return '/admin/dashboard'
  if (normalized === 'SUPPORT_AGENT') return '/agent/dashboard'
  return '/customer/dashboard'
}

export default function AuthPage() {
  const [mode, setMode] = useState(location.pathname.includes('signup') || location.pathname.includes('register') ? 'signup' : 'login')
  const [form, setForm] = useState(emptyForm)
  const [visible, setVisible] = useState({ password: false, confirmPassword: false })
  const [remember, setRemember] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'

  useSessionRestore()

  function switchMode(next) {
    setMode(next)
    setError('')
    setForm(emptyForm)
    window.history.pushState({}, '', next === 'signup' ? '/signup' : '/login')
  }

  function updateField(field) {
    return event => setForm(current => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const validationMessage = validateAuthForm({ mode, ...form, accepted })
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    setBusy(true)
    try {
      if (signup) {
        await registerUser({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password })
        try {
          const session = await loginUser({ email: form.email.trim(), password: form.password })
          saveSession(session, remember)
          window.location.assign(getRoleHome(session.user?.role || session.data?.user?.role || session.role || session.data?.role))
        } catch {
          switchMode('login')
          setError('Your account was created, but automatic sign-in failed. Please sign in.')
        }
        return
      }

      const session = await loginUser({ email: form.email.trim(), password: form.password })
      saveSession(session, remember)
      window.location.assign(getRoleHome(session.user?.role || session.data?.user?.role || session.role || session.data?.role))
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="form-wrap">
        <div className="form-icon"><AppIcon name={signup ? 'person' : 'shield'}/></div>
        <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
        <p className="form-subtitle">{signup ? 'Set up your ResolveX workspace in a few steps.' : 'Sign in to continue to your ResolveX workspace.'}</p>

        <form onSubmit={handleSubmit} noValidate>
          {signup && <label>Full name<input autoComplete="name" value={form.fullName} maxLength={120} placeholder="Alex Morgan" onChange={updateField('fullName')}/></label>}
          <label>Email address<input type="email" autoComplete="email" value={form.email} maxLength={254} placeholder="you@company.com" onChange={updateField('email')}/></label>
          <PasswordField label="Password" value={form.password} onChange={updateField('password')} visible={visible.password} onToggle={() => setVisible(current => ({ ...current, password: !current.password }))} autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Enter your password'}/>
          {signup && <PasswordField label="Confirm password" value={form.confirmPassword} onChange={updateField('confirmPassword')} visible={visible.confirmPassword} onToggle={() => setVisible(current => ({ ...current, confirmPassword: !current.confirmPassword }))} autoComplete="new-password" placeholder="Re-enter your password"/>}

          {signup ? (
            <label className="checkline"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)}/><span>I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</span></label>
          ) : (
            <div className="form-options">
              <label className="checkline"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)}/><span>Remember me</span></label>
              <a href="#forgot" onClick={event => { event.preventDefault(); setError('Password reset is not available yet. Please contact your administrator.') }}>Forgot password?</a>
            </div>
          )}

          {error && <p className={`form-message ${error.startsWith('Account created') ? 'success' : ''}`} role="alert">{error}</p>}
          <button className="submit-button" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create Account' : 'Sign In'}</button>
        </form>

        <p className="switch-copy">{signup ? <>Already have an account? <button onClick={() => switchMode('login')}>Sign in</button></> : <>Don't have an account? <button onClick={() => switchMode('signup')}>Create an account</button></>}</p>
        <p className="security-copy">Protected with enterprise-grade security and encryption.</p>
      </div>
    </AuthLayout>
  )
}

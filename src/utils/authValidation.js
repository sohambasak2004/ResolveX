const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateAuthForm({ mode, fullName, email, password, confirmPassword, accepted }) {
  if (mode === 'signup') {
    if (!fullName.trim() || fullName.length > 120) return 'Enter your name (up to 120 characters).'
    if (!accepted) return 'Please agree to the Terms of Service and Privacy Policy.'
    if (password.length < 8 || password.length > 72) return 'Password must be between 8 and 72 characters.'
    if (password !== confirmPassword) return 'Passwords do not match.'
  } else if (!password) {
    return 'Enter your password.'
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 254) return 'Enter a valid email address.'
  return ''
}

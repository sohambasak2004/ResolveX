import AuthPage from './features/auth/pages/AuthPage.jsx'
import LandingPage from './features/landing/pages/LandingPage.jsx'
import DashboardPage from './features/dashboard/pages/DashboardPage.jsx'

export default function App() {
  const path = window.location.pathname
  if (path === '/login' || path === '/signup' || path === '/register') return <AuthPage />
  if (path.startsWith('/dashboard') || path === '/cases' || path === '/disputes/new' || path === '/profile') return <DashboardPage />
  return <LandingPage />
}

import AuthPage from './features/auth/pages/AuthPage.jsx'
import LandingPage from './features/landing/pages/LandingPage.jsx'
import useRequireSession from './features/auth/hooks/useRequireSession.js'
import PortalShell from './features/portal/PortalShell.jsx'
import { AdminCases, AdminCaseOversight, AdminDashboard, AgentCaseWorkspace, AgentDashboard, AgentQueue } from './features/portal/StaffPages.jsx'
import { CustomerCases, CustomerCaseDetail, CustomerDashboard, CustomerProfile, NewCustomerCase } from './features/portal/CustomerPages.jsx'
import { getHomeForRole, getRole } from './features/portal/portalHelpers.js'
import './styles/portal.css'

function AuthenticatedPortal() {
  const { user, loading, error } = useRequireSession()
  const path = window.location.pathname
  if (loading || (!user && !error)) return <div className="portal-loading full-page" role="status">Loading your workspace…</div>
  if (!user && error) return <main className="portal-auth-error"><h1>We couldn’t load your account</h1><p>{error}</p><a className="portal-button primary" href="/login">Sign in again</a></main>

  const role = getRole(user)
  const home = getHomeForRole(role)
  const roleBase = role === 'ADMIN' ? '/admin' : role === 'SUPPORT_AGENT' ? '/agent' : '/customer'
  const allowed = path.startsWith(roleBase) || (role === 'CUSTOMER' && path === '/profile')
  if (!allowed) { window.location.replace(home); return <div className="portal-loading full-page" role="status">Opening your workspace…</div> }

  let title = 'Dashboard'
  let content
  if (role === 'CUSTOMER') {
    if (path === '/customer/cases/new') { title = 'New dispute'; content = <NewCustomerCase/> }
    else if (path === '/customer/cases') { title = 'My Cases'; content = <CustomerCases/> }
    else if (path.startsWith('/customer/cases/')) { title = 'Case details and tracking'; content = <CustomerCaseDetail caseId={decodeURIComponent(path.split('/').at(-1))}/> }
    else if (path === '/profile') { title = 'Profile'; content = <CustomerProfile user={user}/> }
    else { title = 'Dashboard'; content = <CustomerDashboard/> }
  } else if (role === 'SUPPORT_AGENT') {
    if (path === '/agent/cases') { title = 'Assigned queue'; content = <AgentQueue/> }
    else if (path.startsWith('/agent/cases/')) { title = 'Case investigation'; content = <AgentCaseWorkspace caseId={decodeURIComponent(path.split('/').at(-1))}/> }
    else { title = 'Dashboard'; content = <AgentDashboard/> }
  } else if (role === 'ADMIN') {
    if (path === '/admin/cases') { title = 'All cases'; content = <AdminCases/> }
    else if (path.startsWith('/admin/cases/')) { title = 'Case oversight'; content = <AdminCaseOversight caseId={decodeURIComponent(path.split('/').at(-1))}/> }
    else { title = 'Overview'; content = <AdminDashboard/> }
  }

  return <PortalShell user={user} path={path} title={title}>{content}</PortalShell>
}

export default function App() {
  const path = window.location.pathname
  if (path === '/login' || path === '/signup' || path === '/register') return <AuthPage/>
  if (path.startsWith('/customer/') || path.startsWith('/agent/') || path.startsWith('/admin/') || path === '/profile') return <AuthenticatedPortal/>
  if (path === '/dashboard' || path === '/cases' || path === '/disputes/new') return <AuthenticatedPortal/>
  return <LandingPage/>
}

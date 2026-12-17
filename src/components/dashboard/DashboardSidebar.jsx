import DashboardIcon from './DashboardIcon.jsx'

const items = [
  { label: 'Dashboard', href: '/dashboard', icon: 'grid', route: '/dashboard' },
  { label: 'My Cases', href: '/cases', icon: 'file', route: '/cases' },
  { label: 'New Dispute', href: '/disputes/new', icon: 'plus', route: '/disputes/new' },
  { label: 'Profile', href: '/profile', icon: 'user', route: '/profile' },
]

export default function DashboardSidebar({ currentPath }) {
  return (
    <aside className="dashboard-sidebar">
      <a href="/dashboard" className="dashboard-brand" aria-label="ResolveX dashboard"><span className="dashboard-brand-mark">R</span><span>Resolve<span className="dashboard-brand-x">X</span></span></a>
      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        {items.map(item => <a className={currentPath === item.route ? 'active' : ''} href={item.href} key={item.route}><DashboardIcon name={item.icon}/><span>{item.label}</span></a>)}
      </nav>
      <p className="sidebar-privacy">Only you can see your cases.</p>
    </aside>
  )
}

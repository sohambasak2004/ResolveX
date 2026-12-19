import { useState } from 'react'
import { clearSession } from '../../services/sessionStorage.js'
import { getRole } from './portalHelpers.js'

const links = {
  CUSTOMER: [
    ['Dashboard', '/customer/dashboard', 'grid'], ['My Cases', '/customer/cases', 'file'], ['New Dispute', '/customer/cases/new', 'plus'], ['Profile', '/profile', 'user'],
  ],
  SUPPORT_AGENT: [
    ['Dashboard', '/agent/dashboard', 'grid'], ['Assigned queue', '/agent/cases', 'file'],
  ],
}

function Icon({ name, size = 19 }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const shapes = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
    plus: <><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.5-4.4 3-6.5 7.5-6.5s7 2.1 7.5 6.5"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.6L16.5 9"/></>,
    flag: <><path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{shapes[name] || shapes.file}</svg>
}

export function PortalIcon(props) { return <Icon {...props}/> }

function AccountMenu({ user }) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState(false)
  const initials = (user?.fullName || user?.email || 'User').trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
  function signOut() { clearSession(); window.location.replace('/login') }
  return <div className="portal-account-actions">
    <div className="portal-pop-wrap">
      <button className="portal-icon-button" aria-label="Notifications" onClick={() => { setNotice(value => !value); setOpen(false) }}><Icon name="bell"/></button>
      {notice && <div className="portal-popover">Notifications are not connected to the backend yet.</div>}
    </div>
    <div className="portal-pop-wrap">
      <button className="portal-account-button" aria-expanded={open} onClick={() => { setOpen(value => !value); setNotice(false) }}><span className="portal-avatar">{initials || 'U'}</span><span>{user?.fullName || user?.email || 'Account'}</span><Icon name="chevron" size={16}/></button>
      {open && <div className="portal-popover portal-user-pop"><span>{user?.email}</span><button onClick={signOut}>Sign out</button></div>}
    </div>
  </div>
}

export default function PortalShell({ user, path, title, children }) {
  const role = getRole(user)
  if (role === 'ADMIN') {
    return <div className="admin-shell">
      <header className="admin-topbar"><a href="/admin/dashboard" className="admin-brand"><span className="portal-brand-mark">R</span>Resolve<span>X</span></a><nav><a className={path === '/admin/dashboard' ? 'active' : ''} href="/admin/dashboard">Overview</a><a className={path === '/admin/cases' || path.startsWith('/admin/cases/') ? 'active' : ''} href="/admin/cases">All cases</a></nav><AccountMenu user={user}/></header>
      <main className="admin-main">{children}</main>
    </div>
  }
  const agent = role === 'SUPPORT_AGENT'
  const navItems = links[agent ? 'SUPPORT_AGENT' : 'CUSTOMER']
  return <div className={`portal-shell ${agent ? 'agent-shell' : 'customer-shell'}`}>
    <aside className="portal-sidebar">
      <a href={agent ? '/agent/dashboard' : '/customer/dashboard'} className="portal-brand"><span className="portal-brand-mark">{agent ? '✓' : 'R'}</span><span>Resolve<span>X</span></span></a>
      {agent && <p className="portal-sidebar-kicker">AGENT WORKSPACE</p>}
      <nav className="portal-nav" aria-label="Main navigation">
        {navItems.map(([label, href, icon]) => <a key={href} className={path === href || (href === '/agent/cases' && path.startsWith('/agent/cases/')) || (href === '/customer/cases' && path.startsWith('/customer/cases/')) ? 'active' : ''} href={href}><Icon name={icon}/><span>{label}</span></a>)}
      </nav>
      <p className="portal-sidebar-note">{agent ? <><b>Assigned cases only</b><br/>You can only access cases currently assigned to you.</> : 'Only you can see your cases.'}</p>
    </aside>
    <div className="portal-main-column">
      <header className="portal-topbar"><h1>{agent ? <><span>Support operations</span><b>/</b>{title}</> : title}</h1><AccountMenu user={user}/></header>
      <main className="portal-content">{children}</main>
    </div>
  </div>
}

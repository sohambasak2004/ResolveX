import { useState } from 'react'
import DashboardIcon from './DashboardIcon.jsx'
import { clearSession } from '../../services/sessionStorage.js'

function getInitials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'U'
}

export default function DashboardTopbar({ title, user }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)

  function signOut() {
    clearSession()
    window.location.replace('/login')
  }

  return (
    <header className="dashboard-topbar">
      <h1>{title}</h1>
      <div className="topbar-actions">
        <div className="notice-wrap">
          <button className="icon-button" aria-label="Notifications" aria-expanded={noticeOpen} onClick={() => { setNoticeOpen(open => !open); setMenuOpen(false) }}><DashboardIcon name="bell"/></button>
          {noticeOpen && <div className="notice-popover" role="status">You’re all caught up.</div>}
        </div>
        <div className="user-menu-wrap">
          <button className="user-menu-button" aria-expanded={menuOpen} onClick={() => { setMenuOpen(open => !open); setNoticeOpen(false) }}>
            <span className="user-avatar">{getInitials(user?.fullName)}</span><span className="user-menu-name">{user?.fullName || user?.email || 'Account'}</span><DashboardIcon name="chevron"/>
          </button>
          {menuOpen && <div className="user-popover"><span>{user?.email}</span><button onClick={signOut}>Sign out</button></div>}
        </div>
      </div>
    </header>
  )
}

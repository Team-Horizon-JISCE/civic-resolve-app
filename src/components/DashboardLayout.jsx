import { useState } from 'react'
import { useAuth, normalizeRole } from '../context/authHooks'
import { Link } from '../context/NavigationContext'
import { useNavigation } from '../context/navigationHooks'

const ROLE_LABELS = {
  CITIZEN: 'Citizen',
  FIELD_OFFICER: 'Field officer',
  WARD_ADMIN: 'Ward administrator',
  SUPER_ADMIN: 'Super administrator',
}

export default function DashboardLayout({ children, title, subtitle }) {
  const { user, logout } = useAuth()
  const { location, navigate } = useNavigation()
  const [logoutError, setLogoutError] = useState('')
  const role = normalizeRole(user?.role)
  const dashboardPath = `/dashboard/${role.toLowerCase().replace('_', '-')}`
  const sectionLinks = role === 'CITIZEN'
    ? [
      { label: 'Overview', href: dashboardPath },
      { label: 'Submit a complaint', href: '/complaints/new' },
      { label: 'Track a complaint', href: '/track' },
      { label: 'Recent complaints', href: '#recent-complaints' },
    ]
    : role === 'FIELD_OFFICER'
      ? [
        { label: 'Overview', href: dashboardPath },
        { label: 'Assigned complaints', href: '#recent-complaints' },
        { label: 'Notifications', href: '#notifications' },
      ]
      : [
        { label: 'Overview', href: dashboardPath },
        { label: 'Complaint queue', href: '#recent-complaints' },
        { label: 'Analytics', href: '#analytics' },
        { label: 'Staff management', href: '#staff-management' },
      ]

  async function handleLogout() {
    setLogoutError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to={dashboardPath} aria-label="Civic Resolve home">
          <span className="brand-mark">C</span>
          <span>Civic<span className="brand-accent">Resolve</span></span>
        </Link>
        <div className="topbar-user">
          <div className="user-avatar" aria-hidden="true">{user?.name?.slice(0, 1)?.toUpperCase() || 'U'}</div>
          <div className="user-copy">
            <strong>{user?.name || 'Portal user'}</strong>
            <span>{ROLE_LABELS[role] || 'Account'}</span>
          </div>
          <button className="button button-quiet logout-button" type="button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <p className="sidebar-label">Workspace</p>
          <nav aria-label="Dashboard navigation">
            {sectionLinks.map((item) => {
              const isActive = item.href === location.split('?')[0]
              return item.href.startsWith('#') ? (
                <a className="sidebar-link" href={item.href} key={item.label}>{item.label}</a>
              ) : (
                <Link
                  className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  to={item.href}
                  key={item.label}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="sidebar-note">
            <span className="online-indicator" />
            <span>Secure civic workspace</span>
          </div>
        </aside>
        <main className="main-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{ROLE_LABELS[role] || 'Dashboard'}</p>
              <h1>{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>
          {logoutError && <p className="inline-error" role="alert">{logoutError}</p>}
          {children}
        </main>
      </div>
      <footer className="app-footer">
        <span>Civic Resolve</span>
        <span>Building better neighborhoods, together.</span>
      </footer>
    </div>
  )
}

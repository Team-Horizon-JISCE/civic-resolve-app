import { useEffect } from 'react'
import './App.css'
import { AuthProvider } from './context/AuthContext'
import { normalizeRole, useAuth } from './context/authHooks'
import { Link, NavigationProvider } from './context/NavigationContext'
import { useNavigation } from './context/navigationHooks'
import AdminPanel from './pages/AdminPanel'
import CitizenDashboard from './pages/CitizenDashboard'
import ComplaintForm from './pages/ComplaintForm'
import FieldOfficerDashboard from './pages/FieldOfficerDashboard'
import Login from './pages/Login'
import Signup from './pages/Signup'
import TrackStatus from './pages/TrackStatus'
import { ErrorNotice, LoadingState } from './components/DashboardComponents'

const DASHBOARD_ROUTES = {
  CITIZEN: { path: '/dashboard/citizen', component: CitizenDashboard },
  FIELD_OFFICER: { path: '/dashboard/field-officer', component: FieldOfficerDashboard },
  WARD_ADMIN: { path: '/dashboard/ward-admin', component: AdminPanel },
  SUPER_ADMIN: { path: '/dashboard/super-admin', component: AdminPanel },
}

function Redirect({ to }) {
  const { navigate } = useNavigation()
  useEffect(() => navigate(to, { replace: true }), [navigate, to])
  return <LoadingState label="Opening your workspace…" />
}

function ProtectedRoute({ allowedRole, children }) {
  const { user, loading, sessionError, reloadUser } = useAuth()
  if (loading) return <LoadingState label="Checking your session…" />
  if (sessionError) {
    return (
      <div className="full-page-state">
        <ErrorNotice message={`Unable to verify your session: ${sessionError}`} onRetry={reloadUser} />
      </div>
    )
  }
  if (!user) return <Redirect to="/login" />

  const role = normalizeRole(user.role)
  if (allowedRole && role !== allowedRole) {
    return <Redirect to={DASHBOARD_ROUTES[role]?.path || '/login'} />
  }
  return children
}

function DashboardHome() {
  const { user } = useAuth()
  const Dashboard = DASHBOARD_ROUTES[normalizeRole(user.role)]?.component
  return Dashboard ? <Dashboard /> : <p className="error-notice">Your account role is not supported.</p>
}

function LandingPage() {
  return (
    <main className="landing-page">
      <header className="public-header">
        <Link className="brand" to="/">
          <span className="brand-mark">C</span>
          <span>Civic<span className="brand-accent">Resolve</span></span>
        </Link>
        <Link className="text-link" to="/login">Sign in</Link>
      </header>
      <section className="landing-hero">
        <p className="eyebrow">A better way to make things better</p>
        <h1>Local issues.<br /><span>Visible progress.</span></h1>
        <p className="landing-copy">
          Report civic concerns, follow their progress, and work together toward a cleaner, safer community.
        </p>
        <div className="dashboard-actions">
          <Link className="button button-primary" to="/login">Open your dashboard</Link>
          <Link className="button button-secondary" to="/track">Track a complaint</Link>
        </div>
        <div className="landing-metrics">
          <div><strong>One portal</strong><span>for every neighborhood</span></div>
          <div><strong>Clear updates</strong><span>from submission to resolution</span></div>
          <div><strong>Accountable action</strong><span>for civic teams</span></div>
        </div>
      </section>
    </main>
  )
}

function NotFound() {
  return (
    <main className="public-page">
      <div className="public-content">
        <p className="eyebrow">404 · Page not found</p>
        <h1>This path is unavailable</h1>
        <Link className="button button-primary" to="/">Return home</Link>
      </div>
    </main>
  )
}

function ApplicationRoutes() {
  const { location } = useNavigation()
  const { user, loading, sessionError } = useAuth()
  const path = location.split(/[?#]/)[0]

  if (path === '/login') {
    if (loading) return <LoadingState label="Checking your session…" />
    if (user && !sessionError) {
      return <Redirect to={DASHBOARD_ROUTES[normalizeRole(user.role)]?.path || '/'} />
    }
    return <Login />
  }
  if (path === '/signup') {
    if (loading) return <LoadingState label="Checking your session…" />
    if (user && !sessionError) {
      return <Redirect to={DASHBOARD_ROUTES[normalizeRole(user.role)]?.path || '/'} />
    }
    return <Signup />
  }
  if (path === '/track') return <TrackStatus />
  if (path === '/') {
    if (loading) return <LoadingState label="Loading Civic Resolve…" />
    if (user && !sessionError) {
      return <Redirect to={DASHBOARD_ROUTES[normalizeRole(user.role)]?.path || '/login'} />
    }
    return <LandingPage />
  }
  if (path === '/dashboard') {
    return <ProtectedRoute><DashboardHome /></ProtectedRoute>
  }
  if (path === '/dashboard/citizen') {
    return <ProtectedRoute allowedRole="CITIZEN"><CitizenDashboard /></ProtectedRoute>
  }
  if (path === '/dashboard/field-officer') {
    return <ProtectedRoute allowedRole="FIELD_OFFICER"><FieldOfficerDashboard /></ProtectedRoute>
  }
  if (path === '/dashboard/ward-admin') {
    return <ProtectedRoute allowedRole="WARD_ADMIN"><AdminPanel /></ProtectedRoute>
  }
  if (path === '/dashboard/super-admin') {
    return <ProtectedRoute allowedRole="SUPER_ADMIN"><AdminPanel /></ProtectedRoute>
  }
  if (path === '/complaints/new') {
    return <ProtectedRoute allowedRole="CITIZEN"><ComplaintForm /></ProtectedRoute>
  }
  return <NotFound />
}

export default function App() {
  return (
    <NavigationProvider>
      <AuthProvider>
        <ApplicationRoutes />
      </AuthProvider>
    </NavigationProvider>
  )
}

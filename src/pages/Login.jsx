import { useState } from 'react'
import { useAuth } from '../context/authHooks'
import { Link } from '../context/NavigationContext'
import { useNavigation } from '../context/navigationHooks'

export default function Login() {
  const { login, sessionError } = useAuth()
  const { navigate } = useNavigation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login({ email, password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark">C</span>
          <span>Civic<span className="brand-accent">Resolve</span></span>
        </Link>
        <p className="eyebrow">Community service portal</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to view your role-based workspace.</p>
        {(error || sessionError) && <p className="inline-error" role="alert">{error || sessionError}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="button button-primary button-wide" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-footnote">
          New to the portal? <Link className="text-link" to="/signup">Create a citizen account</Link>
        </p>
        <p className="auth-footnote">Your session is protected with secure HttpOnly cookies.</p>
      </div>
    </main>
  )
}

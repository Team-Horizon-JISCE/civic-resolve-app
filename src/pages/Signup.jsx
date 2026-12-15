import { useState } from 'react'
import api from '../api/axios'
import { Link } from '../context/NavigationContext'

export default function Signup() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      await api.post('/auth/signup', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      setSuccess(true)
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
        <p className="eyebrow">Citizen account</p>
        <h1>Create an account</h1>
        <p className="muted">Register to submit and track civic complaints.</p>
        {success ? (
          <div className="signup-success" role="status">
            <p className="success-note">Your citizen account was created. Sign in to continue.</p>
            <Link className="button button-primary button-wide" to="/login">Go to sign in</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {error && <p className="inline-error" role="alert">{error}</p>}
            <label>
              Full name
              <input
                name="name"
                value={form.name}
                onChange={updateForm}
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              Email address
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateForm}
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
            <label>
              Phone number
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={updateForm}
                autoComplete="tel"
                minLength={7}
                maxLength={30}
                required
              />
            </label>
            <label>
              Password <span className="field-hint">At least 12 characters</span>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={updateForm}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
            </label>
            <label>
              Confirm password
              <input
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={updateForm}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
            </label>
            <button className="button button-primary button-wide" type="submit" disabled={busy}>
              {busy ? 'Creating account…' : 'Create citizen account'}
            </button>
          </form>
        )}
        {!success && (
          <p className="auth-footnote">
            Already registered? <Link className="text-link" to="/login">Sign in</Link>
          </p>
        )}
      </div>
    </main>
  )
}

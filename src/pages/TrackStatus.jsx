import { useEffect, useState } from 'react'
import api from '../api/axios'
import { Link } from '../context/NavigationContext'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorNotice, LoadingState, Panel } from '../components/DashboardComponents'

export default function TrackStatus() {
  const searchParams = new URLSearchParams(window.location.search)
  const initialTrackingId = searchParams.get('trackingId') || ''
  const [trackingId, setTrackingId] = useState(initialTrackingId)
  const [complaint, setComplaint] = useState(null)
  const [loading, setLoading] = useState(Boolean(initialTrackingId))
  const [error, setError] = useState('')
  const [submissionSuccess, setSubmissionSuccess] = useState(searchParams.get('submitted') === '1')

  useEffect(() => {
    if (!initialTrackingId) return undefined
    let active = true
    api.get(`/complaints/track/${encodeURIComponent(initialTrackingId.trim())}`)
      .then((response) => {
        if (active) setComplaint(response.complaint)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [initialTrackingId])

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setComplaint(null)
    setSubmissionSuccess(false)
    try {
      const response = await api.get(`/complaints/track/${encodeURIComponent(trackingId.trim())}`)
      setComplaint(response.complaint)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="public-page">
      <header className="public-header">
        <Link className="brand" to="/">
          <span className="brand-mark">C</span>
          <span>Civic<span className="brand-accent">Resolve</span></span>
        </Link>
        <Link className="text-link" to="/login">Sign in →</Link>
      </header>
      <div className="public-content">
        <p className="eyebrow">Complaint tracking</p>
        <h1>Follow your report</h1>
        <p className="page-subtitle">Enter the tracking ID from your submission confirmation.</p>
        <form className="track-form" onSubmit={submit}>
          <label>
            Tracking ID
            <input
              value={trackingId}
              onChange={(event) => setTrackingId(event.target.value.toUpperCase())}
              placeholder="CIV-…"
              required
              maxLength={40}
            />
          </label>
          <button className="button button-primary" type="submit" disabled={loading}>
            {loading ? 'Checking…' : 'Track status'}
          </button>
        </form>
        {submissionSuccess && !error && (
          <p className="success-note" role="status">Your complaint was submitted successfully. Updates will appear here.</p>
        )}
        {error && <ErrorNotice message={error} />}
        {loading && <LoadingState label="Looking up your complaint…" />}
        {complaint && (
          <Panel title="Complaint update" description={`Tracking ID ${complaint.trackingId}`}>
            <div className="track-status-result">
              <StatusBadge status={complaint.status} />
              <p>Last updated {complaint.updatedAt ? new Date(complaint.updatedAt).toLocaleString() : 'recently'}.</p>
              {complaint.history?.length ? (
                <ol className="timeline">
                  {complaint.history.map((entry, index) => (
                    <li key={`${entry.status}-${entry.changedAt}-${index}`}>
                      <strong>{entry.status.replace('_', ' ')}</strong>
                      <time>{entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''}</time>
                    </li>
                  ))}
                </ol>
              ) : <EmptyState title="No status events yet" />}
            </div>
          </Panel>
        )}
      </div>
    </main>
  )
}
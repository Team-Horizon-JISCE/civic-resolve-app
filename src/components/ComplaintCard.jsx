import { useState } from 'react'
import api from '../api/axios'
import { useAuth, normalizeRole } from '../context/authHooks'
import { Link } from '../context/NavigationContext'
import StatusBadge from './StatusBadge'
import { LoadingState } from './DashboardComponents'

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()
}

export default function ComplaintCard({ complaint, children }) {
  const complaintId = complaint._id || complaint.id
  const trackingId = complaint.trackingId || 'Tracking ID unavailable'
  const { user } = useAuth()
  const [details, setDetails] = useState(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState('')
  const [score, setScore] = useState('5')
  const [feedback, setFeedback] = useState('')
  const [ratingBusy, setRatingBusy] = useState(false)
  const [ratingMessage, setRatingMessage] = useState('')

  async function toggleDetails() {
    if (detailsOpen) {
      setDetailsOpen(false)
      return
    }
    setDetailsOpen(true)
    if (details) return

    setDetailsLoading(true)
    setDetailsError('')
    try {
      const [complaintResponse, historyResponse] = await Promise.all([
        api.get(`/complaints/${complaintId}`),
        api.get(`/complaints/${complaintId}/history`),
      ])
      setDetails({
        ...complaintResponse.complaint,
        history: historyResponse.history || [],
      })
    } catch (requestError) {
      setDetailsError(requestError.message)
    } finally {
      setDetailsLoading(false)
    }
  }

  async function submitRating(event) {
    event.preventDefault()
    setRatingBusy(true)
    setDetailsError('')
    setRatingMessage('')
    try {
      const response = await api.post(`/complaints/${complaintId}/rating`, {
        score: Number(score),
        feedback: feedback.trim(),
      })
      setDetails((current) => ({ ...current, ...response.complaint }))
      setRatingMessage('Thanks — your rating has been submitted.')
    } catch (requestError) {
      setDetailsError(requestError.message)
    } finally {
      setRatingBusy(false)
    }
  }

  return (
    <article className="complaint-card">
      <div className="complaint-card-top">
        <div>
          <p className="eyebrow">{trackingId}</p>
          <h3>{complaint.title || 'Civic complaint'}</h3>
        </div>
        <StatusBadge status={complaint.status} />
      </div>
      {complaint.description && <p className="complaint-description">{complaint.description}</p>}
      <div className="complaint-meta">
        <span>{complaint.category || 'General'}</span>
        <span>Submitted {formatDate(complaint.createdAt)}</span>
      </div>
      <div className="complaint-card-actions">
        {trackingId !== 'Tracking ID unavailable' && (
          <Link className="text-link" to={`/track?trackingId=${encodeURIComponent(trackingId)}`}>
            Track complaint
          </Link>
        )}
        {complaintId && (
          <button className="text-button" type="button" onClick={toggleDetails}>
            {detailsOpen ? 'Hide details' : 'View details'}
          </button>
        )}
        {complaintId && <span className="muted small-text">Reference {String(complaintId).slice(-8)}</span>}
      </div>
      {detailsOpen && (
        <section className="complaint-detail-panel" aria-label="Complaint details">
          {detailsLoading && <LoadingState label="Loading complaint details…" />}
          {detailsError && <p className="inline-error" role="alert">{detailsError}</p>}
          {details && (
            <>
              <p>{details.location?.address || 'Location unavailable'}</p>
              <p className="muted small-text">
                Priority: {details.priority || '—'}
                {details.slaDeadline && ` · SLA deadline: ${formatDate(details.slaDeadline)}`}
                {details.slaStatus && ` · SLA: ${details.slaStatus.replaceAll('_', ' ')}`}
              </p>
              {details.images?.length > 0 && (
                <div className="complaint-media">
                  {details.images.map((image, index) => (
                    <a href={image} target="_blank" rel="noreferrer" key={`${image}-${index}`}>
                      <img src={image} alt={`Complaint attachment ${index + 1}`} loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
              {details.resolutionProof?.imageUrl && (
                <div className="resolution-proof">
                  <a href={details.resolutionProof.imageUrl} target="_blank" rel="noreferrer">
                    View resolution proof
                  </a>
                  {details.resolutionProof.note && <p>{details.resolutionProof.note}</p>}
                </div>
              )}
              {details.history?.length > 0 && (
                <ol className="detail-history">
                  {details.history.map((entry, index) => (
                    <li key={`${entry.eventType}-${entry.createdAt}-${index}`}>
                      <strong>{(entry.eventType || entry.newStatus || 'update').replaceAll('_', ' ')}</strong>
                      {entry.remarks && <span>{entry.remarks}</span>}
                      <time>{entry.createdAt ? new Date(entry.createdAt).toLocaleString() : ''}</time>
                    </li>
                  ))}
                </ol>
              )}
              {details.citizenRating?.score ? (
                <p className="success-note">
                  Your rating: {details.citizenRating.score}/5
                  {details.citizenRating.feedback ? ` — ${details.citizenRating.feedback}` : ''}
                </p>
              ) : normalizeRole(user?.role) === 'CITIZEN' && details.status === 'resolved' ? (
                <form className="rating-form" onSubmit={submitRating}>
                  <label>
                    Rate this resolution
                    <select value={score} onChange={(event) => setScore(event.target.value)}>
                      {[5, 4, 3, 2, 1].map((value) => (
                        <option value={value} key={value}>{value} / 5</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Feedback (optional)
                    <textarea
                      value={feedback}
                      onChange={(event) => setFeedback(event.target.value)}
                      maxLength={2000}
                      rows={2}
                    />
                  </label>
                  <button className="button button-secondary" type="submit" disabled={ratingBusy}>
                    {ratingBusy ? 'Submitting…' : 'Submit rating'}
                  </button>
                  {ratingMessage && <p className="success-note" role="status">{ratingMessage}</p>}
                </form>
              ) : null}
            </>
          )}
        </section>
      )}
      {children}
    </article>
  )
}
import { useRef, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/authHooks'
import useComplaints from '../hooks/useComplaints'
import useDashboardData from '../hooks/useDashboardData'
import ComplaintCard from '../components/ComplaintCard'
import DashboardLayout from '../components/DashboardLayout'
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  NotificationPanel,
  Panel,
  StatCard,
} from '../components/DashboardComponents'

function ComplaintActions({ complaint, onUpdated }) {
  const [remarks, setRemarks] = useState('')
  const [proof, setProof] = useState(null)
  const proofInput = useRef(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const nextStatus = complaint.status === 'assigned'
    ? 'in_progress'
    : complaint.status === 'in_progress'
      ? 'resolved'
      : ''

  async function updateStatus(event) {
    event.preventDefault()
    setBusy('status')
    setError('')
    setMessage('')
    try {
      await api.patch(`/complaints/${complaint._id}/status`, {
        status: nextStatus,
        remarks,
      })
      setRemarks('')
      setMessage(`Complaint marked ${nextStatus.replace('_', ' ')}.`)
      await onUpdated()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  async function uploadProof(event) {
    event.preventDefault()
    if (!proof) {
      setError('Choose an image file before uploading proof.')
      return
    }
    const body = new FormData()
    body.append('proof', proof)
    if (note.trim()) body.append('note', note.trim())
    setBusy('proof')
    setError('')
    setMessage('')
    try {
      await api.post(`/complaints/${complaint._id}/proof`, body)
      setProof(null)
      setNote('')
      if (proofInput.current) proofInput.current.value = ''
      setMessage('Resolution proof uploaded.')
      await onUpdated()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="complaint-actions">
      {nextStatus && (
        <form className="action-form" onSubmit={updateStatus}>
          <label>
            Update status to <strong>{nextStatus.replace('_', ' ')}</strong>
            {nextStatus === 'resolved' && <span className="required-note">Resolution remarks required</span>}
            <textarea
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder={nextStatus === 'resolved' ? 'Describe the resolution…' : 'Add an optional update…'}
              required={nextStatus === 'resolved'}
              maxLength={2000}
              rows={2}
            />
          </label>
          <button className="button button-secondary" type="submit" disabled={busy !== ''}>
            {busy === 'status' ? 'Saving…' : 'Update status'}
          </button>
        </form>
      )}
      {!['closed', 'rejected'].includes(complaint.status) && (
        <form className="action-form proof-form" onSubmit={uploadProof}>
          <label>
            Resolution proof
            <input
              ref={proofInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setProof(event.target.files?.[0] || null)}
            />
          </label>
          <label>
            Note (optional)
            <input
              type="text"
              maxLength={2000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add context for the citizen"
            />
          </label>
          <button className="button button-quiet" type="submit" disabled={busy !== ''}>
            {busy === 'proof' ? 'Uploading…' : 'Upload proof'}
          </button>
        </form>
      )}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {message && <p className="success-note" role="status">{message}</p>}
    </div>
  )
}

export default function FieldOfficerDashboard() {
  const { user } = useAuth()
  const dashboard = useDashboardData(user.role)
  const complaintList = useComplaints({ page: 1, limit: 8, sort: 'desc' })
  const overview = dashboard.data.overview?.data
  const notifications = dashboard.data.notifications?.notifications || []

  return (
    <DashboardLayout
      title="Field operations"
      subtitle="Review assigned reports, update progress, and attach resolution evidence."
    >
      {(dashboard.error || complaintList.error) && (
        <ErrorNotice message={dashboard.error || complaintList.error} onRetry={() => {
          dashboard.refresh()
          complaintList.refresh()
        }} />
      )}
      {dashboard.loading && !overview ? (
        <LoadingState />
      ) : (
        <div className="stat-grid">
          <StatCard label="Assigned complaints" value={overview?.totalComplaints} note="In your queue" tone="blue" />
          <StatCard label="Pending assignments" value={overview?.pendingComplaints} note="Awaiting work" tone="amber" />
          <StatCard label="In progress" value={overview?.inProgressComplaints} note="Currently underway" tone="violet" />
          <StatCard label="Resolved" value={overview?.resolvedComplaints} note="Resolved or closed" tone="green" />
        </div>
      )}
      <div className="dashboard-columns">
        <Panel
          title="Recent assigned complaints"
          description="Only complaints assigned to your account are shown."
          id="recent-complaints"
        >
          {complaintList.loading ? (
            <LoadingState label="Loading assigned complaints…" />
          ) : complaintList.complaints.length ? (
            <div className="complaint-list">
              {complaintList.complaints.map((complaint) => (
                <ComplaintCard complaint={complaint} key={complaint._id}>
                  <ComplaintActions
                    complaint={complaint}
                    onUpdated={async () => {
                      await Promise.all([complaintList.refresh(), dashboard.refresh()])
                    }}
                  />
                </ComplaintCard>
              ))}
            </div>
          ) : (
            <EmptyState title="No assigned complaints">
              New assignments will appear here.
            </EmptyState>
          )}
        </Panel>
        <Panel title="Notifications" description="Assignment and SLA updates." id="notifications">
          {dashboard.loading && !dashboard.data.notifications ? (
            <LoadingState label="Loading notifications…" />
          ) : (
            <NotificationPanel
              notifications={notifications}
              unreadCount={dashboard.data.unreadCount?.unreadCount || 0}
              onChanged={dashboard.refresh}
            />
          )}
        </Panel>
      </div>
    </DashboardLayout>
  )
}

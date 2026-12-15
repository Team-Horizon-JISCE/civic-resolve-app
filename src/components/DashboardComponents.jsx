import api from '../api/axios'
import { useState } from 'react'

export function StatCard({ label, value, note, tone = 'blue' }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <p>{label}</p>
      <strong>{value ?? 0}</strong>
      {note && <span>{note}</span>}
    </article>
  )
}

export function Panel({ title, description, action, id, children, className = '' }) {
  return (
    <section className={`panel ${className}`} id={id}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {description && <p className="muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function LoadingState({ label = 'Loading dashboard…' }) {
  return (
    <div className="state-card" role="status">
      <span className="loading-dot" />
      <p>{label}</p>
    </div>
  )
}

export function EmptyState({ title = 'Nothing here yet', children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">—</span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  )
}

export function ErrorNotice({ message, onRetry }) {
  return (
    <div className="error-notice" role="alert">
      <span>{message || 'Something went wrong. Please try again.'}</span>
      {onRetry && <button className="button button-quiet" onClick={onRetry} type="button">Retry</button>}
    </div>
  )
}

export function DateRangeFilter({ value, onChange }) {
  return (
    <div className="date-filter" aria-label="Filter dashboard date range">
      <label>
        From
        <input
          type="date"
          value={value.from || ''}
          onChange={(event) => onChange({ ...value, from: event.target.value })}
        />
      </label>
      <label>
        To
        <input
          type="date"
          value={value.to || ''}
          onChange={(event) => onChange({ ...value, to: event.target.value })}
        />
      </label>
      <button className="button button-quiet" type="button" onClick={() => onChange({ from: '', to: '' })}>
        Clear
      </button>
    </div>
  )
}

export function TrendChart({ items = [] }) {
  const maxValue = Math.max(1, ...items.flatMap((item) => [
    item.complaintCount || 0,
    item.resolvedComplaintCount || 0,
  ]))
  if (!items.length) return <EmptyState title="No monthly activity in this range" />
  return (
    <div className="trend-chart" role="img" aria-label="Monthly complaints and resolutions">
      <div className="chart-legend">
        <span><i className="legend-dot legend-complaints" />Complaints</span>
        <span><i className="legend-dot legend-resolved" />Resolved</span>
      </div>
      <div className="chart-columns">
        {items.map((item) => (
          <div className="chart-column" key={item.month}>
            <div className="chart-bars">
              <span
                className="chart-bar bar-complaints"
                style={{ height: `${Math.max(3, (item.complaintCount / maxValue) * 100)}%` }}
                title={`${item.complaintCount} complaints`}
              />
              <span
                className="chart-bar bar-resolved"
                style={{ height: `${Math.max(3, (item.resolvedComplaintCount / maxValue) * 100)}%` }}
                title={`${item.resolvedComplaintCount} resolved`}
              />
            </div>
            <span className="chart-month">{item.month}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function BreakdownList({ items = [], labelKey, countKey = 'totalComplaints', showStatusBreakdown = true }) {
  const maxValue = Math.max(1, ...items.map((item) => item[countKey] || 0))
  if (!items.length) return <EmptyState title="No statistics available" />
  return (
    <div className="breakdown-list">
      {items.map((item) => {
        const count = item[countKey] || 0
        return (
          <div className="breakdown-row" key={item.departmentId || item.wardId || item[labelKey]}>
            <div className="breakdown-label">
              <span>{item[labelKey] || 'Unassigned'}</span>
              <strong>{count}</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${(count / maxValue) * 100}%` }} />
            </div>
            {showStatusBreakdown && (
              <div className="breakdown-details">
                <span>{item.pendingComplaints || 0} pending</span>
                <span>{item.resolvedComplaints || 0} resolved</span>
                <span>{item.inProgressComplaints || 0} in progress</span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function NotificationPanel({ notifications = [], unreadCount = 0, onChanged }) {
  const [pendingId, setPendingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)

  async function markRead(id) {
    setPendingId(id)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/notifications/${id}/read`, {})
      setSuccess('Notification marked as read.')
      await onChanged?.()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  async function markAllRead() {
    setBulkBusy(true)
    setError('')
    setSuccess('')
    try {
      const response = await api.patch('/notifications/read-all', {})
      setSuccess(`${response.modifiedCount || 0} notifications marked as read.`)
      await onChanged?.()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBulkBusy(false)
    }
  }

  async function deleteNotification(id) {
    setPendingId(id)
    setError('')
    setSuccess('')
    try {
      await api.delete(`/notifications/${id}`)
      setSuccess('Notification deleted.')
      await onChanged?.()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <div className="notification-panel">
      <div className="notification-summary">
        <span>{unreadCount} unread</span>
        {unreadCount > 0 && (
          <button className="text-button" type="button" onClick={markAllRead} disabled={bulkBusy}>
            {bulkBusy ? 'Updating…' : 'Mark all read'}
          </button>
        )}
      </div>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="success-note" role="status">{success}</p>}
      {!notifications.length ? (
        <EmptyState title="You're all caught up" />
      ) : (
        <ul className="notification-list">
          {notifications.map((notification) => (
            <li className={notification.read ? 'notification-read' : 'notification-unread'} key={notification._id}>
              <div>
                <strong>{notification.title || notification.type}</strong>
                <p>{notification.message}</p>
                <time dateTime={notification.createdAt}>
                  {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}
                </time>
              </div>
              <div className="notification-actions">
                {!notification.read && (
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => markRead(notification._id)}
                    disabled={pendingId === notification._id || bulkBusy}
                    aria-label="Mark notification as read"
                  >
                    {pendingId === notification._id ? '…' : '✓'}
                  </button>
                )}
                <button
                  className="icon-button notification-delete"
                  type="button"
                  onClick={() => deleteNotification(notification._id)}
                  disabled={pendingId === notification._id || bulkBusy}
                  aria-label="Delete notification"
                >
                  {pendingId === notification._id ? '…' : '×'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

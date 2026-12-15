const STATUS_LABELS = {
  pending: 'Pending',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
  rejected: 'Rejected',
}

export default function StatusBadge({ status }) {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : 'unknown'
  return (
    <span className={`status-badge status-${normalizedStatus}`}>
      {STATUS_LABELS[normalizedStatus] || 'Unknown'}
    </span>
  )
}
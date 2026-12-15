import { useAuth } from '../context/authHooks'
import { Link } from '../context/NavigationContext'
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

export default function CitizenDashboard() {
  const { user } = useAuth()
  const dashboard = useDashboardData(user.role)
  const complaintList = useComplaints({ page: 1, limit: 6, sort: 'desc' })
  const overview = dashboard.data.overview?.data
  const notifications = dashboard.data.notifications?.notifications || []

  return (
    <DashboardLayout
      title={`Welcome${user.name ? `, ${user.name.split(' ')[0]}` : ''}`}
      subtitle="Keep track of the issues you have reported in your community."
    >
      <div className="dashboard-actions">
        <Link className="button button-primary" to="/complaints/new">＋ Submit a complaint</Link>
        <Link className="button button-secondary" to="/track">Track a complaint</Link>
      </div>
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
          <StatCard label="Total submitted" value={overview?.totalComplaints} note="All your reports" tone="blue" />
          <StatCard label="Pending" value={overview?.pendingComplaints} note="Awaiting action" tone="amber" />
          <StatCard label="Resolved" value={overview?.resolvedComplaints} note="Resolved or closed" tone="green" />
          <StatCard label="In progress" value={overview?.inProgressComplaints} note="Being worked on" tone="violet" />
        </div>
      )}

      <div className="dashboard-columns citizen-columns">
        <Panel
          title="Recent complaints"
          description="Your latest reports and their current status."
          id="recent-complaints"
          action={<Link className="text-link" to="/track">Track by ID →</Link>}
        >
          {complaintList.loading ? (
            <LoadingState label="Loading your complaints…" />
          ) : complaintList.complaints.length ? (
            <div className="complaint-list">
              {complaintList.complaints.map((complaint) => (
                <ComplaintCard complaint={complaint} key={complaint._id} />
              ))}
            </div>
          ) : (
            <EmptyState title="No complaints submitted">
              Submit your first report to start tracking a local issue.
            </EmptyState>
          )}
        </Panel>
        <Panel
          title="Notifications"
          description="Updates about assignments and complaint progress."
          id="notifications"
        >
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
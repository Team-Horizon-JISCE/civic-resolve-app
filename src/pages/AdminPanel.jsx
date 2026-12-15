import { useState } from 'react'
import api from '../api/axios'
import { useAuth, normalizeRole } from '../context/authHooks'
import useComplaints from '../hooks/useComplaints'
import useDashboardData from '../hooks/useDashboardData'
import ComplaintCard from '../components/ComplaintCard'
import DashboardLayout from '../components/DashboardLayout'
import { DepartmentManagement, SlaRuleManagement } from '../components/AdminModules'
import {
  BreakdownList,
  DateRangeFilter,
  EmptyState,
  ErrorNotice,
  LoadingState,
  NotificationPanel,
  Panel,
  StatCard,
  TrendChart,
} from '../components/DashboardComponents'

function objectIdValue(value) {
  return value && typeof value === 'object' ? value._id || value.id || '' : value || ''
}

function AssignmentForm({ complaint, officers, onUpdated }) {
  const [officerId, setOfficerId] = useState(String(objectIdValue(complaint.assignedOfficer)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const departmentId = String(objectIdValue(complaint.assignedDepartment))
  const wardId = String(objectIdValue(complaint.wardId))
  const eligibleOfficers = officers.filter((officer) =>
    String(officer.wardId) === wardId &&
    String(officer.departmentId) === departmentId)

  async function submit(event) {
    event.preventDefault()
    if (!officerId) {
      setError('Select an active field officer.')
      return
    }
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/complaints/${complaint._id}/assign`, { assignedOfficerId: officerId })
      setSuccess('Complaint assigned successfully.')
      await onUpdated()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  if (!eligibleOfficers.length) {
    return <p className="muted small-text">No active field officer is available for this complaint&apos;s ward and department.</p>
  }

  return (
    <form className="assignment-form" onSubmit={submit}>
      <label>
        Assign to field officer
        <select value={officerId} onChange={(event) => setOfficerId(event.target.value)}>
          <option value="">Select an officer</option>
          {eligibleOfficers.map((officer) => (
            <option key={officer.id} value={officer.id}>
              {officer.name}
            </option>
          ))}
        </select>
      </label>
      <button className="button button-secondary" type="submit" disabled={busy}>
        {busy ? 'Assigning…' : 'Assign complaint'}
      </button>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="success-note" role="status">{success}</p>}
    </form>
  )
}

function StaffManagement({ staff, departments, isSuperAdmin, onChanged }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'FIELD_OFFICER',
    wardId: '',
    departmentId: '',
  })
  const [busy, setBusy] = useState(false)
  const [statusBusy, setStatusBusy] = useState('')
  const [error, setError] = useState('')
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [editing, setEditing] = useState('')
  const [editLoading, setEditLoading] = useState('')
  const [editBusy, setEditBusy] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'FIELD_OFFICER',
    wardId: '',
    departmentId: '',
  })
  const [success, setSuccess] = useState('')

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function createStaff(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setTemporaryPassword('')
    const body = { name: form.name, email: form.email, phone: form.phone }
    if (isSuperAdmin) {
      body.role = form.role
      body.wardId = form.wardId
      body.departmentId = form.departmentId
    }
    try {
      const response = await api.post('/staff', body)
      setTemporaryPassword(response.temporaryPassword || '')
      setForm((current) => ({ ...current, name: '', email: '', phone: '' }))
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(person) {
    setStatusBusy(person.id)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/staff/${person.id}/status`, { isActive: !person.isActive })
      setSuccess(`Staff account ${person.isActive ? 'deactivated' : 'reactivated'}.`)
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setStatusBusy('')
    }
  }

  async function editStaff(person) {
    setError('')
    setSuccess('')
    setEditLoading(person.id)
    try {
      const response = await api.get(`/staff/${person.id}`)
      setEditing(person.id)
      setEditForm({
        name: response.staff.name || '',
        email: response.staff.email || '',
        phone: response.staff.phone || '',
        role: response.staff.role || 'FIELD_OFFICER',
        wardId: response.staff.wardId || '',
        departmentId: response.staff.departmentId || '',
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setEditLoading('')
    }
  }

  async function saveStaff(event) {
    event.preventDefault()
    setEditBusy(true)
    setError('')
    setSuccess('')
    try {
      const body = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
      }
      if (isSuperAdmin) {
        body.role = editForm.role
        body.wardId = editForm.wardId.trim()
        body.departmentId = editForm.departmentId
      }
      await api.patch(`/staff/${editing}`, body)
      setEditing('')
      setSuccess('Staff profile updated.')
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setEditBusy(false)
    }
  }

  return (
    <div className="staff-management">
      <details className="create-staff">
        <summary>{isSuperAdmin ? 'Create staff account' : 'Add a field officer'}</summary>
        <form className="staff-form" onSubmit={createStaff}>
          <label>
            Full name
            <input name="name" value={form.name} onChange={updateForm} required maxLength={100} />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={updateForm} required maxLength={254} />
          </label>
          <label>
            Phone
            <input name="phone" type="tel" value={form.phone} onChange={updateForm} required maxLength={30} />
          </label>
          {isSuperAdmin && (
            <>
              <label>
                Role
                <select name="role" value={form.role} onChange={updateForm}>
                  <option value="FIELD_OFFICER">Field officer</option>
                  <option value="WARD_ADMIN">Ward admin</option>
                </select>
              </label>
              <label>
                Ward ID
                <input
                  name="wardId"
                  value={form.wardId}
                  onChange={updateForm}
                  required
                  placeholder="MongoDB ward ObjectId"
                />
              </label>
              <label>
                Department
                <select name="departmentId" value={form.departmentId} onChange={updateForm} required>
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option value={department._id} key={department._id}>
                      {department.name} · {department.ward}
                    </option>
                  ))}
                </select>
                {!departments.length && (
                  <span className="field-hint">No departments are available from the API.</span>
                )}
              </label>
            </>
          )}
          <button className="button button-primary" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create staff account'}
          </button>
        </form>
        {temporaryPassword && (
          <div className="temporary-password" role="status">
            <strong>Temporary password — share securely, it is shown once:</strong>
            <code>{temporaryPassword}</code>
          </div>
        )}
      </details>

      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="success-note" role="status">{success}</p>}
      {editing && (
        <form className="staff-edit-form" onSubmit={saveStaff}>
          <strong>Edit staff profile</strong>
          <label>Name<input value={editForm.name} onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))} required maxLength={100} /></label>
          <label>Email<input type="email" value={editForm.email} onChange={(event) => setEditForm((current) => ({ ...current, email: event.target.value }))} required maxLength={254} /></label>
          <label>Phone<input type="tel" value={editForm.phone} onChange={(event) => setEditForm((current) => ({ ...current, phone: event.target.value }))} required maxLength={30} /></label>
          {isSuperAdmin && (
            <>
              <label>
                Role
                <select value={editForm.role} onChange={(event) => setEditForm((current) => ({ ...current, role: event.target.value }))}>
                  <option value="FIELD_OFFICER">Field officer</option>
                  <option value="WARD_ADMIN">Ward admin</option>
                </select>
              </label>
              <label>
                Ward ID
                <input value={editForm.wardId} onChange={(event) => setEditForm((current) => ({ ...current, wardId: event.target.value }))} required pattern="[a-fA-F0-9]{24}" title="Enter a valid 24-character Ward ObjectId." />
              </label>
              <label>
                Department
                <select value={editForm.departmentId} onChange={(event) => setEditForm((current) => ({ ...current, departmentId: event.target.value }))} required>
                  <option value="">Select department</option>
                  {departments.map((department) => (
                    <option value={department._id} key={department._id}>{department.name} · {department.ward}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          <div className="staff-edit-actions">
            <button className="button button-primary" type="submit" disabled={editBusy}>
              {editBusy ? 'Saving…' : 'Save changes'}
            </button>
            <button className="button button-quiet" type="button" onClick={() => setEditing('')} disabled={editBusy}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {!staff.length ? (
        <EmptyState title="No staff records found" />
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Role</th><th>Ward</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {staff.map((person) => (
                <tr key={person.id}>
                  <td><strong>{person.name}</strong><span className="table-subtext">{person.email}</span></td>
                  <td>{person.role.replace('_', ' ')}</td>
                  <td>{person.wardId ? String(person.wardId).slice(-6) : 'City-wide'}</td>
                  <td><span className={`staff-state ${person.isActive ? 'staff-active' : 'staff-inactive'}`}>
                    {person.isActive ? 'Active' : 'Inactive'}
                  </span></td>
                  <td>
                    <button
                      className="text-button staff-edit-button"
                      type="button"
                      onClick={() => editStaff(person)}
                      disabled={statusBusy === person.id || editLoading === person.id}
                    >
                      {editLoading === person.id ? 'Loading…' : 'Edit'}
                    </button>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => toggleActive(person)}
                      disabled={statusBusy === person.id}
                    >
                      {statusBusy === person.id ? 'Saving…' : person.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function AdminPanel() {
  const { user } = useAuth()
  const role = normalizeRole(user.role)
  const isSuperAdmin = role === 'SUPER_ADMIN'
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
  const dashboard = useDashboardData(role, dateRange)
  const complaintFilters = {
    page: 1,
    limit: 8,
    sort: 'desc',
    ...(dateRange.from ? { dateFrom: dateRange.from } : {}),
    ...(dateRange.to ? { dateTo: `${dateRange.to}T23:59:59.999Z` } : {}),
  }
  const complaintList = useComplaints(complaintFilters)
  const overview = dashboard.data.overview?.data
  const sla = dashboard.data['sla-performance']?.data
  const slaAnalytics = dashboard.data['sla-analytics']
  const slaRules = dashboard.data['sla-rules']?.rules || []
  const staff = dashboard.data.staff?.staff || []
  const departments = dashboard.data.departments?.departments || []
  const officers = staff.filter((person) => person.role === 'FIELD_OFFICER' && person.isActive)

  async function refreshAll() {
    dashboard.refresh()
    complaintList.refresh()
  }

  return (
    <DashboardLayout
      title={isSuperAdmin ? 'City operations' : 'Ward operations'}
      subtitle={isSuperAdmin
        ? 'A city-wide view of complaints, service performance, and staff.'
        : 'Monitor your ward, support field officers, and keep service levels on track.'}
    >
      <div className="admin-toolbar">
        <DateRangeFilter value={dateRange} onChange={setDateRange} />
        <button className="button button-quiet" type="button" onClick={refreshAll}>Refresh data</button>
      </div>
      {(dashboard.error || complaintList.error) && (
        <ErrorNotice message={dashboard.error || complaintList.error} onRetry={refreshAll} />
      )}
      {dashboard.loading && !overview ? (
        <LoadingState />
      ) : (
        <div className="stat-grid">
          <StatCard label={isSuperAdmin ? 'City-wide complaints' : 'Ward complaints'} value={overview?.totalComplaints} note="In selected period" tone="blue" />
          <StatCard label="Pending" value={overview?.pendingComplaints} note="Awaiting assignment or action" tone="amber" />
          <StatCard label="Resolved" value={overview?.resolvedComplaints} note="Resolved or closed" tone="green" />
          <StatCard label="In progress" value={overview?.inProgressComplaints} note="Currently underway" tone="violet" />
        </div>
      )}

      {(isSuperAdmin || role === 'WARD_ADMIN') && (
        <section className="stat-grid sla-stat-grid" aria-label="SLA performance">
          <StatCard label="SLA compliance" value={`${sla?.slaCompliancePercentage ?? 0}%`} note="Of eligible resolved complaints" tone="green" />
          <StatCard label="On-time resolutions" value={sla?.onTimeResolvedComplaints} note="Resolved by deadline" tone="blue" />
          <StatCard label="Overdue complaints" value={sla?.overdueComplaints} note="Open and past deadline" tone="red" />
          <StatCard label="Late resolutions" value={sla?.lateResolvedComplaints} note="Resolved after deadline" tone="amber" />
        </section>
      )}

      <div className="analytics-grid" id="analytics">
        {isSuperAdmin && (
          <Panel title="Monthly complaint trends" description="New complaints and resolutions by UTC month." className="chart-panel">
            <TrendChart items={dashboard.data['monthly-trends']?.data?.months || []} />
          </Panel>
        )}
        {isSuperAdmin && (
          <Panel title="Department performance" description="Complaint volume and status mix by department.">
            <BreakdownList items={dashboard.data['department-wise']?.data?.departments || []} labelKey="departmentName" />
          </Panel>
        )}
        <Panel title={isSuperAdmin ? 'Ward overview' : 'Your ward statistics'} description="Complaint volume and status mix by ward.">
          <BreakdownList items={dashboard.data['ward-wise']?.data?.wards || []} labelKey="wardName" />
        </Panel>
        <Panel title="SLA escalations by department" description="Escalation totals in your authorized scope.">
          <BreakdownList
            items={slaAnalytics?.escalationsByDepartment || []}
            labelKey="departmentName"
            countKey="escalationCount"
            showStatusBreakdown={false}
          />
        </Panel>
        <Panel title="SLA escalations by ward" description="Escalation totals in your authorized scope.">
          <BreakdownList
            items={slaAnalytics?.escalationsByWard || []}
            labelKey="wardName"
            countKey="escalationCount"
            showStatusBreakdown={false}
          />
        </Panel>
      </div>

      <div className="dashboard-columns">
        <Panel title="SLA rules" description="Read-only for ward admins; managed by super admins.">
          <SlaRuleManagement
            rules={slaRules}
            isSuperAdmin={isSuperAdmin}
            onChanged={dashboard.refresh}
          />
        </Panel>
        {isSuperAdmin && (
          <Panel title="Department management" description="Configure service categories and ward coverage.">
            <DepartmentManagement
              departments={departments}
              onChanged={refreshAll}
            />
          </Panel>
        )}
      </div>

      <div className="dashboard-columns">
        <Panel
          title="Complaint queue"
          description="Complaints within your authorized scope."
          id="recent-complaints"
        >
          {complaintList.loading ? (
            <LoadingState label="Loading complaints…" />
          ) : complaintList.complaints.length ? (
            <div className="complaint-list">
              {complaintList.complaints.map((complaint) => (
                <ComplaintCard complaint={complaint} key={complaint._id}>
                  {!['closed', 'rejected'].includes(complaint.status) && (
                    <AssignmentForm complaint={complaint} officers={officers} onUpdated={refreshAll} />
                  )}
                </ComplaintCard>
              ))}
            </div>
          ) : (
            <EmptyState title="No complaints in this period">
              New complaints within your scope will appear here.
            </EmptyState>
          )}
        </Panel>
        <div className="side-stack">
          <Panel title="Notifications" description="Complaint and SLA updates." id="notifications">
            <NotificationPanel
              notifications={dashboard.data.notifications?.notifications || []}
              unreadCount={dashboard.data.unreadCount?.unreadCount || 0}
              onChanged={dashboard.refresh}
            />
          </Panel>
          <Panel title={isSuperAdmin ? 'Staff management' : 'Field officer management'} id="staff-management">
            {dashboard.loading && !dashboard.data.staff ? (
              <LoadingState label="Loading staff…" />
            ) : (
              <StaffManagement
                staff={staff}
                departments={departments}
                isSuperAdmin={isSuperAdmin}
                onChanged={refreshAll}
              />
            )}
          </Panel>
        </div>
      </div>
      <p className="scope-note">
        {isSuperAdmin
          ? 'City-wide analytics are generated from backend complaint records.'
          : `Ward data is restricted to ${user.ward || 'your assigned ward'} by the backend.`}
      </p>
    </DashboardLayout>
  )
}
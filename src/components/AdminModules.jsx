import { useState } from 'react'
import api from '../api/axios'
import { EmptyState } from './DashboardComponents'

function departmentForm(department) {
  return {
    name: department?.name || '',
    ward: department?.ward || '',
    description: department?.description || '',
    categories: (department?.categories || []).join(', '),
  }
}

function toDepartmentPayload(form) {
  return {
    name: form.name.trim(),
    ward: form.ward.trim(),
    description: form.description.trim(),
    categories: form.categories.split(',').map((category) => category.trim()).filter(Boolean),
  }
}

export function DepartmentManagement({ departments = [], onChanged }) {
  const [form, setForm] = useState(departmentForm())
  const [editing, setEditing] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function editDepartment(id) {
    setError('')
    setSuccess('')
    setPendingId(id)
    try {
      const response = await api.get(`/departments/${id}`)
      setForm(departmentForm(response.department))
      setEditing(id)
      setFormOpen(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  function cancelEdit() {
    setEditing('')
    setForm(departmentForm())
    setFormOpen(false)
    setError('')
  }

  async function saveDepartment(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const body = toDepartmentPayload(form)
    if (body.categories.length > 100) {
      setError('A department can have at most 100 categories.')
      return
    }
    if (body.categories.some((category) => category.length > 100)) {
      setError('Each category must be 100 characters or fewer.')
      return
    }

    setBusy(true)
    try {
      if (editing) {
        await api.patch(`/departments/${editing}`, body)
        setSuccess('Department updated.')
      } else {
        await api.post('/departments', body)
        setSuccess('Department created.')
      }
      setEditing('')
      setForm(departmentForm())
      setFormOpen(false)
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(department) {
    setPendingId(department._id)
    setError('')
    setSuccess('')
    try {
      await api.patch(`/departments/${department._id}`, { isActive: !department.isActive })
      setSuccess(`Department ${department.isActive ? 'deactivated' : 'activated'}.`)
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <div className="staff-management">
      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="success-note" role="status">{success}</p>}
      <button
        className="button button-secondary"
        type="button"
        onClick={() => {
          setEditing('')
          setForm(departmentForm())
          setFormOpen((open) => !open)
          setError('')
        }}
      >
        {formOpen && !editing ? 'Close form' : 'Create department'}
      </button>
      {formOpen && (
        <form className="staff-form" onSubmit={saveDepartment}>
          <label>
            Department name
            <input name="name" value={form.name} onChange={updateForm} required maxLength={150} />
          </label>
          <label>
            Ward label
            <input name="ward" value={form.ward} onChange={updateForm} required maxLength={100} />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={updateForm} maxLength={2000} rows={2} />
          </label>
          <label>
            Categories (comma-separated)
            <input
              name="categories"
              value={form.categories}
              onChange={updateForm}
              placeholder="Roads, Street lighting"
            />
          </label>
          <div className="staff-edit-actions">
            <button className="button button-primary" type="submit" disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save department' : 'Create department'}
            </button>
            {editing && (
              <button className="button button-quiet" type="button" onClick={cancelEdit} disabled={busy}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      {!departments.length ? (
        <EmptyState title="No departments found" />
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Department</th><th>Ward</th><th>Categories</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department._id}>
                  <td><strong>{department.name}</strong><span className="table-subtext">{department.description || 'No description'}</span></td>
                  <td>{department.ward}</td>
                  <td>{department.categories?.join(', ') || '—'}</td>
                  <td><span className={`staff-state ${department.isActive ? 'staff-active' : 'staff-inactive'}`}>
                    {department.isActive ? 'Active' : 'Inactive'}
                  </span></td>
                  <td className="table-actions">
                    <button className="text-button" type="button" onClick={() => editDepartment(department._id)} disabled={pendingId === department._id}>
                      {pendingId === department._id ? 'Loading…' : 'Edit'}
                    </button>
                    <button className="text-button" type="button" onClick={() => toggleActive(department)} disabled={pendingId === department._id}>
                      {department.isActive ? 'Deactivate' : 'Activate'}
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

function slaForm(rule) {
  return {
    category: rule?.category || '',
    priority: rule?.priority || 'medium',
    resolutionHours: rule?.resolutionHours ?? 24,
    escalationIntervalHours: rule?.escalationIntervalHours ?? 24,
    reminderBeforeHours: rule?.reminderBeforeHours ?? 6,
  }
}

export function SlaRuleManagement({ rules = [], isSuperAdmin, onChanged }) {
  const [form, setForm] = useState(slaForm())
  const [editing, setEditing] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pendingId, setPendingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function updateForm(event) {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: ['resolutionHours', 'escalationIntervalHours', 'reminderBeforeHours'].includes(name)
        ? Number(value)
        : value,
    }))
  }

  async function editRule(id) {
    setError('')
    setSuccess('')
    setPendingId(id)
    try {
      const response = await api.get(`/sla/rules/${id}`)
      setForm(slaForm(response.rule))
      setEditing(id)
      setFormOpen(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  async function saveRule(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (form.reminderBeforeHours > form.resolutionHours) {
      setError('Reminder lead time cannot exceed the resolution time.')
      return
    }
    setBusy(true)
    try {
      if (editing) {
        await api.patch(`/sla/rules/${editing}`, {
          resolutionHours: form.resolutionHours,
          escalationIntervalHours: form.escalationIntervalHours,
          reminderBeforeHours: form.reminderBeforeHours,
        })
        setSuccess('SLA rule updated.')
      } else {
        await api.post('/sla/rules', form)
        setSuccess('SLA rule created.')
      }
      setForm(slaForm())
      setEditing('')
      setFormOpen(false)
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function setRuleActive(rule, isActive) {
    setPendingId(rule._id)
    setError('')
    setSuccess('')
    try {
      if (isActive) {
        await api.patch(`/sla/rules/${rule._id}`, { isActive: true })
      } else {
        await api.delete(`/sla/rules/${rule._id}`)
      }
      setSuccess(`SLA rule ${isActive ? 'activated' : 'deactivated'}.`)
      await onChanged()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPendingId('')
    }
  }

  return (
    <div className="staff-management">
      {error && <p className="inline-error" role="alert">{error}</p>}
      {success && <p className="success-note" role="status">{success}</p>}
      {isSuperAdmin && (
        <button
          className="button button-secondary"
          type="button"
          onClick={() => {
            setEditing('')
            setForm(slaForm())
            setFormOpen((open) => !open)
            setError('')
          }}
        >
          {formOpen && !editing ? 'Close form' : 'Create SLA rule'}
        </button>
      )}
      {formOpen && isSuperAdmin && (
        <form className="staff-form" onSubmit={saveRule}>
          <label>
            Category
            <input name="category" value={form.category} onChange={updateForm} required maxLength={100} disabled={Boolean(editing)} />
          </label>
          <label>
            Priority
            <select name="priority" value={form.priority} onChange={updateForm} disabled={Boolean(editing)}>
              {['low', 'medium', 'high', 'critical'].map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </label>
          <label>Resolution hours<input type="number" name="resolutionHours" min="1" max="8760" value={form.resolutionHours} onChange={updateForm} required /></label>
          <label>Escalation interval hours<input type="number" name="escalationIntervalHours" min="1" max="8760" value={form.escalationIntervalHours} onChange={updateForm} required /></label>
          <label>Reminder lead hours<input type="number" name="reminderBeforeHours" min="0" max="8760" value={form.reminderBeforeHours} onChange={updateForm} required /></label>
          <button className="button button-primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save rule' : 'Create rule'}
          </button>
        </form>
      )}
      {!rules.length ? (
        <EmptyState title="No SLA rules available" />
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Category</th><th>Priority</th><th>Resolution</th><th>Reminder</th><th>Status</th>{isSuperAdmin && <th>Actions</th>}</tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule._id}>
                  <td>{rule.category}</td>
                  <td>{rule.priority}</td>
                  <td>{rule.resolutionHours}h</td>
                  <td>{rule.reminderBeforeHours}h before</td>
                  <td><span className={`staff-state ${rule.isActive ? 'staff-active' : 'staff-inactive'}`}>{rule.isActive ? 'Active' : 'Inactive'}</span></td>
                  {isSuperAdmin && (
                    <td className="table-actions">
                      <button className="text-button" type="button" onClick={() => editRule(rule._id)} disabled={pendingId === rule._id}>
                        {pendingId === rule._id ? 'Loading…' : 'Edit'}
                      </button>
                      <button className="text-button" type="button" onClick={() => setRuleActive(rule, !rule.isActive)} disabled={pendingId === rule._id}>
                        {rule.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

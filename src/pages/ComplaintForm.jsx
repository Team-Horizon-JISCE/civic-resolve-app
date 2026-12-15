import { useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import { Link } from '../context/NavigationContext'
import DashboardLayout from '../components/DashboardLayout'
import { ErrorNotice, LoadingState } from '../components/DashboardComponents'

const INITIAL_FORM = {
  title: '',
  description: '',
  category: '',
  district: '',
  municipality: '',
  wardId: '',
  address: '',
  latitude: '',
  longitude: '',
}

export default function ComplaintForm() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [departments, setDepartments] = useState([])
  const [departmentsLoading, setDepartmentsLoading] = useState(true)
  const [departmentsError, setDepartmentsError] = useState('')
  const [wards, setWards] = useState([])
  const [wardsLoading, setWardsLoading] = useState(true)
  const [wardsError, setWardsError] = useState('')
  const [images, setImages] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [submittedComplaint, setSubmittedComplaint] = useState(null)
  const categories = useMemo(
    () => [...new Set(departments.flatMap((department) => department.categories || []))].sort(),
    [departments],
  )
  const districts = useMemo(
    () => [...new Set(wards.map((ward) => ward.district))].sort((left, right) => left.localeCompare(right)),
    [wards],
  )
  const municipalities = useMemo(
    () => [...new Set(
      wards
        .filter((ward) => ward.district === form.district)
        .map((ward) => ward.municipality),
    )].sort((left, right) => left.localeCompare(right)),
    [wards, form.district],
  )
  const availableWards = useMemo(
    () => wards
      .filter((ward) => ward.district === form.district && ward.municipality === form.municipality)
      .sort((left, right) => Number(left.wardNumber) - Number(right.wardNumber)),
    [wards, form.district, form.municipality],
  )

  useEffect(() => {
    let active = true
    api.get('/departments')
      .then((response) => {
        if (active) setDepartments(response.departments || [])
      })
      .catch((requestError) => {
        if (active) setDepartmentsError(requestError.message)
      })
      .finally(() => {
        if (active) setDepartmentsLoading(false)
      })
    api.get('/wards')
      .then((response) => {
        if (active) setWards(response.wards || [])
      })
      .catch((requestError) => {
        if (active) setWardsError(requestError.message)
      })
      .finally(() => {
        if (active) setWardsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function updateDistrict(event) {
    const district = event.target.value
    setForm((current) => ({ ...current, district, municipality: '', wardId: '' }))
  }

  function updateMunicipality(event) {
    const municipality = event.target.value
    setForm((current) => ({ ...current, municipality, wardId: '' }))
  }

  function updateImages(event) {
    const selected = Array.from(event.target.files || [])
    if (selected.length > 5) {
      setError('Choose no more than five images.')
      setImages([])
      event.target.value = ''
      return
    }
    if (selected.some((image) => image.size > 5 * 1024 * 1024)) {
      setError('Each image must be 5 MB or smaller.')
      setImages([])
      event.target.value = ''
      return
    }
    setError('')
    setImages(selected)
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const body = new FormData()
    body.append('title', form.title.trim())
    body.append('description', form.description.trim())
    body.append('category', form.category)
    body.append('wardId', form.wardId.trim())
    body.append('locationAddress', form.address.trim())
    body.append('latitude', form.latitude)
    body.append('longitude', form.longitude)
    images.forEach((image) => body.append('images', image))
    try {
      const response = await api.post('/complaints', body)
      setSubmittedComplaint(response.complaint || {})
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout title="Submit a complaint" subtitle="Give your local service team the information they need to respond.">
      <div className="form-page-intro">
        <Link className="text-link" to="/dashboard">← Back to dashboard</Link>
      </div>
      {departmentsError && <ErrorNotice message={`Could not load complaint categories: ${departmentsError}`} />}
      {wardsError && <ErrorNotice message={`Could not load ward options: ${wardsError}`} />}
      {!wardsLoading && !wardsError && wards.length === 0 && (
        <ErrorNotice message="No ward locations are configured yet. Contact your portal administrator." />
      )}
      {submittedComplaint ? (
        <section className="form-card submission-confirmation" role="status">
          <p className="eyebrow">Complaint submitted</p>
          <h2>Your report is with the service team.</h2>
          <p className="muted">You can follow updates using the tracking ID below.</p>
          {submittedComplaint.trackingId && (
            <>
              <strong className="tracking-id">{submittedComplaint.trackingId}</strong>
              <Link
                className="button button-primary"
                to={`/track?trackingId=${encodeURIComponent(submittedComplaint.trackingId)}&submitted=1`}
              >
                Track this complaint
              </Link>
            </>
          )}
          <Link className="text-link" to="/dashboard">Return to dashboard</Link>
        </section>
      ) : (
      <form className="form-card complaint-form" onSubmit={submit}>
        {(departmentsLoading || wardsLoading) && <LoadingState label="Loading complaint options…" />}
        <div className="form-grid">
          <label className="form-span-2">
            Complaint title
            <input name="title" value={form.title} onChange={updateForm} required maxLength={200} />
          </label>
          <label>
            Category
            {categories.length ? (
              <select name="category" value={form.category} onChange={updateForm} required>
                <option value="">Select a category</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            ) : (
              <input name="category" value={form.category} onChange={updateForm} required maxLength={100} />
            )}
          </label>
          <label>
            District
            <select value={form.district} onChange={updateDistrict} required disabled={wardsLoading || districts.length === 0}>
              <option value="">Select district</option>
              {districts.map((district) => <option key={district} value={district}>{district}</option>)}
            </select>
          </label>
          <label>
            Municipality / Corporation
            <select
              value={form.municipality}
              onChange={updateMunicipality}
              required
              disabled={!form.district || municipalities.length === 0}
            >
              <option value="">Select municipality</option>
              {municipalities.map((municipality) => (
                <option key={municipality} value={municipality}>{municipality}</option>
              ))}
            </select>
          </label>
          <label>
            Ward Number
            <select
              name="wardId"
              value={form.wardId}
              onChange={updateForm}
              required
              disabled={!form.municipality || availableWards.length === 0}
            >
              <option value="">Select ward</option>
              {availableWards.map((ward) => (
                <option key={ward._id} value={ward._id}>
                  {ward.wardNumber} — {ward.wardName}
                </option>
              ))}
            </select>
          </label>
          <label className="form-span-2">
            Description
            <textarea name="description" value={form.description} onChange={updateForm} required maxLength={10000} rows={5} />
          </label>
          <label className="form-span-2">
            Location address
            <input name="address" value={form.address} onChange={updateForm} required maxLength={500} />
          </label>
          <label>
            Latitude
            <input name="latitude" type="number" step="any" min="-90" max="90" value={form.latitude} onChange={updateForm} required />
          </label>
          <label>
            Longitude
            <input name="longitude" type="number" step="any" min="-180" max="180" value={form.longitude} onChange={updateForm} required />
          </label>
          <label className="form-span-2">
            Photos (optional, up to 5)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={updateImages}
            />
          </label>
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button
          className="button button-primary"
          type="submit"
          disabled={busy || departmentsLoading || wardsLoading || !form.wardId}
        >
          {busy ? 'Submitting…' : 'Submit complaint'}
        </button>
      </form>
      )}
    </DashboardLayout>
  )
}
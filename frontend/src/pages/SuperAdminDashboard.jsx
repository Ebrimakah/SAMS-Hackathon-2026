import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getLoggedInUser } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

const emptyUser = {
  fullName: '',
  email: '',
  password: '',
  role: 'STUDENT',
  faculty: '',
  department: '',
  studentId: '',
  programme: ''
}

const emptyUnit = { name: '', type: 'DEPARTMENT', facultyId: '' }

function SuperAdminDashboard() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const loggedInUser = getLoggedInUser()
  const [applications, setApplications] = useState([])
  const [users, setUsers] = useState([])
  const [organizationUnits, setOrganizationUnits] = useState([])
  const [form, setForm] = useState(emptyUser)
  const [unitForm, setUnitForm] = useState(emptyUnit)
  const [editingUserId, setEditingUserId] = useState(null)
  const [editingUnitId, setEditingUnitId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [applicationData, userData, unitData] = await Promise.all([
        apiRequest('/api/applications'),
        apiRequest('/api/users'),
        apiRequest('/api/organization-units?includeInactive=true')
      ])
      setApplications(applicationData)
      setUsers(userData)
      setOrganizationUnits(unitData)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load system information.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData() // oxlint-disable-line react(set-state-in-effect)
  }, [loadData])

  const pendingApplications = applications.filter(
    application => application.status !== 'Completed'
  ).length
  const completedApplications = applications.filter(
    application => application.status === 'Completed'
  ).length

  function getApplicationType(type) {
    const types = {
      leave: 'Leave of Absence',
      transcript: 'Academic Transcript',
      certificate: 'Student Certificate',
      other: 'Other Request'
    }

    return t(types[type?.toLowerCase()] || type || 'Not specified')
  }

  function resetForm() {
    setForm(emptyUser)
    setEditingUserId(null)
  }

  function startEditing(user) {
    setEditingUserId(user.id)
    setForm({
      fullName: user.fullName,
      email: user.email,
      password: '',
      role: user.role,
      faculty: user.faculty || '',
      department: user.department || '',
      studentId: user.studentId || '',
      programme: user.programme || ''
    })
    setError('')
    setMessage('')
  }

  async function saveUser(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const requestBody = {
      fullName: form.fullName,
      role: form.role,
      faculty: form.faculty,
      department: form.department,
      studentId: form.studentId,
      programme: form.programme
    }

    if (form.password) requestBody.password = form.password

    try {
      if (editingUserId) {
        await apiRequest(`/api/users/${editingUserId}`, {
          method: 'PUT',
          body: requestBody
        })
        setMessage('User account updated.')
      } else {
        await apiRequest('/api/users/managed', {
          method: 'POST',
          body: { ...requestBody, email: form.email, password: form.password }
        })
        setMessage('User account created.')
      }
      resetForm()
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this user.')
    } finally {
      setSaving(false)
    }
  }

  function resetUnitForm() {
    setUnitForm(emptyUnit)
    setEditingUnitId(null)
  }

  function startEditingUnit(unit) {
    setEditingUnitId(unit.id)
    setUnitForm({
      name: unit.name,
      type: unit.type,
      facultyId: unit.facultyId ? String(unit.facultyId) : ''
    })
  }

  async function saveUnit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    const body = {
      name: unitForm.name,
      type: unitForm.type,
      facultyId: unitForm.facultyId ? Number(unitForm.facultyId) : null
    }
    try {
      if (editingUnitId) {
        await apiRequest(`/api/organization-units/${editingUnitId}`, {
          method: 'PUT',
          body
        })
        setMessage('Organization unit updated.')
      } else {
        await apiRequest('/api/organization-units', { method: 'POST', body })
        setMessage('Organization unit created.')
      }
      resetUnitForm()
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this organization unit.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleUnitActive(unit) {
    setError('')
    setMessage('')
    try {
      await apiRequest(`/api/organization-units/${unit.id}/active?active=${!unit.active}`, {
        method: 'PATCH'
      })
      setMessage(unit.active ? 'Organization unit deactivated.' : 'Organization unit activated.')
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update organization unit.')
    }
  }

  async function toggleActive(user) {
    setError('')
    setMessage('')
    try {
      await apiRequest(`/api/users/${user.id}/active?active=${!user.active}`, {
        method: 'PATCH'
      })
      setMessage(user.active ? 'Account deactivated.' : 'Account activated.')
      await loadData()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update account status.')
    }
  }

  function handleLogout() {
    localStorage.removeItem('loggedInUser')
    navigate('/login')
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>
          <SidebarLink to="/super-admin-dashboard" icon="dashboard" className="active">
            {t('Dashboard')}
          </SidebarLink>
          <SidebarLink href="#users" icon="users">
            {t('User Management')}
          </SidebarLink>
          <SidebarLink href="#applications" icon="monitor">
            {t('Application Monitoring')}
          </SidebarLink>
        </nav>
        <SidebarLogoutButton onClick={handleLogout}>{t('Logout')}</SidebarLogoutButton>
        <div className="university-logo-container">
          <div className="sidebar-divider"></div>
          <img
            src="/bsu-logo.png.png"
            alt={t('Baku State University')}
            className="university-logo"
          />
          <p>{t('Baku State University')}</p>
          <div className="sidebar-divider"></div>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <h1>{t('Super Administrator Dashboard')}</h1>
            <p>{t('Manage accounts and monitor the S.A.M.S. platform.')}</p>
          </div>
          <div className="student-info"><span>{t('Super Administrator')}</span></div>
        </header>

        {error && <p role="alert" style={{ color: 'red' }}>{t(error)}</p>}
        {message && <p role="status">{t(message)}</p>}

        <section className="dashboard-overview">
          <h2>{t('System Overview')}</h2>
          <div className="dashboard-cards">
            <div className="dashboard-card">
              <h3>{t('Total Users')}</h3>
              <p>{users.length}</p>
            </div>
            <div className="dashboard-card">
              <h3>{t('Total Applications')}</h3>
              <p>{applications.length}</p>
            </div>
            <div className="dashboard-card">
              <h3>{t('In Progress')}</h3>
              <p>{pendingApplications}</p>
            </div>
            <div className="dashboard-card">
              <h3>{t('Completed')}</h3>
              <p>{completedApplications}</p>
            </div>
          </div>
        </section>

        <section className="dashboard-section" id="users">
          <h2>{t('User Management')}</h2>
          <form className="application-form" onSubmit={saveUser}>
            <div className="form-group">
              <label htmlFor="fullName">{t('Full Name')}</label>
              <input
                id="fullName"
                value={form.fullName}
                onChange={event => setForm({ ...form, fullName: event.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">{t('Email')}</label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={event => setForm({ ...form, email: event.target.value })}
                required
                disabled={Boolean(editingUserId)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="accountPassword">
                {editingUserId ? t('New Password (optional)') : t('Password')}
              </label>
              <input
                id="accountPassword"
                type="password"
                value={form.password}
                onChange={event => setForm({ ...form, password: event.target.value })}
                minLength={8}
                required={!editingUserId}
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label htmlFor="role">{t('Role')}</label>
              <select
                id="role"
                value={form.role}
                onChange={event => setForm({ ...form, role: event.target.value })}
              >
                <option value="STUDENT">{t('Student')}</option>
                <option value="FACULTY_STAFF">{t('Faculty Staff')}</option>
                <option value="ADMINISTRATOR">{t('Administrator')}</option>
                <option value="SUPER_ADMIN">{t('Super Administrator')}</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="faculty">{t('Faculty (required for Faculty Staff)')}</label>
              <select
                id="faculty"
                value={form.faculty}
                onChange={event => setForm({ ...form, faculty: event.target.value, department: '' })}
              >
                <option value="">{t('Select a faculty')}</option>
                {organizationUnits.filter(unit => unit.type === 'FACULTY' && unit.active).map(unit => (
                  <option key={unit.id} value={unit.name}>{t(unit.name)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="department">{t('Department')}</label>
              <select
                id="department"
                value={form.department}
                onChange={event => setForm({ ...form, department: event.target.value })}
              >
                <option value="">{t('Select a department')}</option>
                {organizationUnits
                  .filter(unit => unit.type === 'DEPARTMENT' && unit.active &&
                    (!form.faculty || unit.facultyId ===
                      organizationUnits.find(faculty => faculty.type === 'FACULTY' &&
                        faculty.name === form.faculty)?.id))
                  .map(unit => (
                    <option key={unit.id} value={unit.name}>{t(unit.name)}</option>
                  ))}
              </select>
            </div>
            {form.role === 'STUDENT' && (
              <>
                <div className="form-group">
                  <label htmlFor="studentId">{t('Student Id')}</label>
                  <input
                    id="studentId"
                    value={form.studentId}
                    onChange={event => setForm({ ...form, studentId: event.target.value })}
                    maxLength={80}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="programme">{t('Programme')}</label>
                  <input
                    id="programme"
                    value={form.programme}
                    onChange={event => setForm({ ...form, programme: event.target.value })}
                    maxLength={200}
                  />
                </div>
              </>
            )}
            <div className="profile-actions">
              <button className="primary-button" disabled={saving}>
                {saving ? t('Saving...') : editingUserId ? t('Save User') : t('Create User')}
              </button>
              {editingUserId && (
                <button type="button" className="secondary-button" onClick={resetForm}>
                  {t('Cancel')}
                </button>
              )}
            </div>
          </form>

          <div className="table-container">
            {loading ? <p>{t('Loading accounts...')}</p> : (
              <table>
                <thead>
                  <tr>
                    <th>{t('Name')}</th>
                    <th>{t('Email')}</th>
                    <th>{t('Role')}</th>
                    <th>{t('Faculty')}</th>
                    <th>{t('State')}</th>
                    <th>{t('Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>{user.fullName}</td>
                      <td>{user.email}</td>
                      <td>{t(user.role)}</td>
                      <td>{user.faculty || '—'}</td>
                      <td>{t(user.active ? 'Active' : 'Inactive')}</td>
                      <td>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => startEditing(user)}
                        >
                          {t('Edit')}
                        </button>{' '}
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => toggleActive(user)}
                          disabled={saving || (user.active && user.id === loggedInUser?.id)}
                        >
                          {t(user.active ? 'Deactivate' : 'Activate')}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan="6">{t('No user accounts found.')}</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="dashboard-section" id="organization-units">
          <h2>{t('Faculty Departments and Offices')}</h2>
          <form className="application-form" onSubmit={saveUnit}>
            <div className="form-group">
              <label htmlFor="unitName">{t('Name')}</label>
              <input
                id="unitName"
                value={unitForm.name}
                onChange={event => setUnitForm({ ...unitForm, name: event.target.value })}
                required
                maxLength={200}
              />
            </div>
            <div className="form-group">
              <label htmlFor="unitType">{t('Organization Unit Type')}</label>
              <select
                id="unitType"
                value={unitForm.type}
                onChange={event => setUnitForm({
                  ...unitForm,
                  type: event.target.value,
                  facultyId: event.target.value === 'DEPARTMENT' ? unitForm.facultyId : ''
                })}
              >
                <option value="DEPARTMENT">{t('Department')}</option>
                <option value="OFFICE">{t('Office')}</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="unitFaculty">{t('Faculty')}</label>
              <select
                id="unitFaculty"
                value={unitForm.facultyId}
                onChange={event => setUnitForm({ ...unitForm, facultyId: event.target.value })}
                required={unitForm.type === 'DEPARTMENT'}
              >
                <option value="">{t('Select a faculty')}</option>
                {organizationUnits.filter(unit => unit.type === 'FACULTY' && unit.active).map(unit => (
                  <option key={unit.id} value={unit.id}>{t(unit.name)}</option>
                ))}
              </select>
            </div>
            <div className="profile-actions">
              <button className="primary-button" disabled={saving}>
                {saving ? t('Saving...') : editingUnitId ? t('Save Changes') : t('Create Organization Unit')}
              </button>
              {editingUnitId && (
                <button type="button" className="secondary-button" onClick={resetUnitForm}>
                  {t('Cancel')}
                </button>
              )}
            </div>
          </form>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>{t('Name')}</th>
                  <th>{t('Organization Unit Type')}</th>
                  <th>{t('Faculty')}</th>
                  <th>{t('State')}</th>
                  <th>{t('Action')}</th>
                </tr>
              </thead>
              <tbody>
                {organizationUnits.map(unit => (
                  <tr key={unit.id}>
                    <td>{unit.name}</td>
                    <td>{t(unit.type)}</td>
                    <td>{unit.facultyName || '—'}</td>
                    <td>{t(unit.active ? 'Active' : 'Inactive')}</td>
                    <td>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => startEditingUnit(unit)}
                        disabled={unit.type === 'FACULTY'}
                      >
                        {t('Edit')}
                      </button>{' '}
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => toggleUnitActive(unit)}
                        disabled={unit.type === 'FACULTY' || saving}
                      >
                        {t(unit.active ? 'Deactivate' : 'Activate')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="dashboard-section" id="applications">
          <h2>{t('Application Monitoring')}</h2>
          <p>{t('System-wide request status and routing.')}</p>
          <div className="table-container">
            {loading ? <p>{t('Loading applications...')}</p> : (
              <table>
                <thead>
                  <tr>
                    <th>{t('Application Number')}</th>
                    <th>{t('Student')}</th>
                    <th>{t('Faculty')}</th>
                    <th>{t('Type')}</th>
                    <th>{t('Status')}</th>
                    <th>{t('Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(application => (
                    <tr key={application.id}>
                      <td>{application.applicationNumber || application.id}</td>
                      <td>{application.studentName}</td>
                      <td>{application.faculty}</td>
                      <td>{getApplicationType(application.applicationType)}</td>
                      <td>{t(application.status)}</td>
                      <td>
                        <Link to={`/application-details/${application.id}`} className="application-link">
                          {t('View Details')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {applications.length === 0 && (
                    <tr><td colSpan="6">{t('No requests found.')}</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default SuperAdminDashboard

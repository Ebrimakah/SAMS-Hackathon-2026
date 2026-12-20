import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getLoggedInUser } from '../api'
import '../App.css'

const emptyUser = {
  fullName: '',
  email: '',
  password: '',
  role: 'STUDENT',
  faculty: '',
  department: ''
}

function SuperAdminDashboard() {
  const navigate = useNavigate()
  const loggedInUser = getLoggedInUser()
  const [applications, setApplications] = useState([])
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyUser)
  const [editingUserId, setEditingUserId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadData() {
    try {
      const [applicationData, userData] = await Promise.all([
        apiRequest('/api/applications'),
        apiRequest('/api/users')
      ])
      setApplications(applicationData)
      setUsers(userData)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load system information.')
    } finally {
      setLoading(false)
    }
  }

  // oxlint-disable-next-line react(set-state-in-effect) -- this effect fetches initial server state.
  useEffect(() => {
    loadData()
  }, [])

  const pendingApplications = applications.filter(
    application => application.status !== 'Completed'
  ).length
  const completedApplications = applications.filter(
    application => application.status === 'Completed'
  ).length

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
      department: user.department || ''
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
      department: form.department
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

  async function toggleActive(user) {
    setError('')
    setMessage('')
    try {
      await apiRequest(`/api/users/${user.id}/active?active=${!user.active}`, {
        method: 'PATCH'
      })
      setMessage(`Account ${user.active ? 'deactivated' : 'activated'}.`)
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
          <p>Application Forwarding and Tracking System</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>
          <Link to="/super-admin-dashboard" className="active">Dashboard</Link>
          <a href="#users">User Management</a>
          <a href="#applications">Application Monitoring</a>
        </nav>
        <button onClick={handleLogout} className="logout-button">Logout</button>
        <div className="university-logo-container">
          <div className="sidebar-divider"></div>
          <img
            src="/bsu-logo.png.png"
            alt="Baku State University Logo"
            className="university-logo"
          />
          <p>Baku State University</p>
          <div className="sidebar-divider"></div>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <h1>Super Administrator Dashboard</h1>
            <p>Manage accounts and monitor the S.A.M.S. platform.</p>
          </div>
          <div className="student-info"><span>Super Administrator</span></div>
        </header>

        {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
        {message && <p role="status">{message}</p>}

        <section className="dashboard-overview">
          <h2>System Overview</h2>
          <div className="dashboard-cards">
            <div className="dashboard-card">
              <h3>Total Users</h3>
              <p>{users.length}</p>
            </div>
            <div className="dashboard-card">
              <h3>Total Applications</h3>
              <p>{applications.length}</p>
            </div>
            <div className="dashboard-card">
              <h3>In Progress</h3>
              <p>{pendingApplications}</p>
            </div>
            <div className="dashboard-card">
              <h3>Completed</h3>
              <p>{completedApplications}</p>
            </div>
          </div>
        </section>

        <section className="dashboard-section" id="users">
          <h2>User Management</h2>
          <form className="application-form" onSubmit={saveUser}>
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                value={form.fullName}
                onChange={event => setForm({ ...form, fullName: event.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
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
                {editingUserId ? 'New Password (optional)' : 'Password'}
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
              <label htmlFor="role">Role</label>
              <select
                id="role"
                value={form.role}
                onChange={event => setForm({ ...form, role: event.target.value })}
              >
                <option value="STUDENT">Student</option>
                <option value="FACULTY_STAFF">Faculty Staff</option>
                <option value="ADMINISTRATOR">Administrator</option>
                <option value="SUPER_ADMIN">Super Administrator</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="faculty">Faculty (required for Faculty Staff)</label>
              <input
                id="faculty"
                value={form.faculty}
                onChange={event => setForm({ ...form, faculty: event.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="department">Department</label>
              <input
                id="department"
                value={form.department}
                onChange={event => setForm({ ...form, department: event.target.value })}
              />
            </div>
            <div className="profile-actions">
              <button className="primary-button" disabled={saving}>
                {saving ? 'Saving...' : editingUserId ? 'Save User' : 'Create User'}
              </button>
              {editingUserId && (
                <button type="button" className="secondary-button" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-container">
            {loading ? <p>Loading accounts...</p> : (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Faculty</th>
                    <th>State</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>{user.fullName}</td>
                      <td>{user.email}</td>
                      <td>{user.role}</td>
                      <td>{user.faculty || '—'}</td>
                      <td>{user.active ? 'Active' : 'Inactive'}</td>
                      <td>
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => startEditing(user)}
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => toggleActive(user)}
                          disabled={saving || (user.active && user.id === loggedInUser?.id)}
                        >
                          {user.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan="6">No user accounts found.</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="dashboard-section" id="applications">
          <h2>Application Monitoring</h2>
          <p>System-wide request status and routing.</p>
          <div className="table-container">
            {loading ? <p>Loading applications...</p> : (
              <table>
                <thead>
                  <tr>
                    <th>Application Number</th>
                    <th>Student</th>
                    <th>Faculty</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(application => (
                    <tr key={application.id}>
                      <td>{application.applicationNumber || application.id}</td>
                      <td>{application.studentName}</td>
                      <td>{application.faculty}</td>
                      <td>{application.applicationType}</td>
                      <td>{application.status}</td>
                      <td>
                        <Link to={`/application-details/${application.id}`} className="application-link">
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {applications.length === 0 && (
                    <tr><td colSpan="6">No requests found.</td></tr>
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

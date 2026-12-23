import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function StudentProfile() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [student, setStudent] = useState(null)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest('/api/users/me')
      .then(setStudent)
      .catch(requestError => {
        setError(requestError.message || 'Unable to load your profile.')
      })
      .finally(() => setLoading(false))
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setStudent(previous => ({ ...previous, [name]: value }))
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const updated = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: { fullName: student.fullName, programme: student.programme }
      })
      setStudent(updated)
      setEditing(false)
    } catch (requestError) {
      setError(requestError.message || 'Unable to update your profile.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    apiRequest('/api/users/me')
      .then(setStudent)
      .catch(requestError => {
        setError(requestError.message || 'Unable to reload your profile.')
      })
      .finally(() => setEditing(false))
  }

  function handleLogout() {
    localStorage.removeItem('loggedInUser')
    navigate('/login')
  }

  const fields = student ? [
    { key: 'fullName', label: 'Full Name', editable: true },
    { key: 'studentId', label: 'Student Id' },
    { key: 'email', label: 'Email' },
    { key: 'faculty', label: 'Faculty' },
    { key: 'department', label: 'Department' },
    { key: 'programme', label: 'Programme', editable: true }
  ] : []

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>
          <SidebarLink to="/student-dashboard" icon="dashboard">
            {t('Dashboard')}
          </SidebarLink>
          <SidebarLink to="/submit-application" icon="submit">
            {t('Submit Application')}
          </SidebarLink>
          <SidebarLink to="/student-dashboard#applications" icon="applications">
            {t('My Applications')}
          </SidebarLink>
          <SidebarLink to="/student-profile" icon="profile">
            {t('My Profile')}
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
        <div className="dashboard-header">
          <div>
            <h1>{t('My Profile')}</h1>
            <p>{t('View and manage your student information.')}</p>
          </div>
        </div>

        {loading && <p>{t('Loading profile...')}</p>}
        {error && <p role="alert">{t(error)}</p>}

        {!loading && student && (
          <form className="profile-card" onSubmit={handleSave}>
            <div className="profile-header">
              <div className="profile-avatar">
                {(student.fullName || '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <h2>{student.fullName}</h2>
                <p>{t(student.role)}</p>
              </div>
            </div>

            <div className="profile-details">
              {fields.map(({ key, label, editable }) => (
                <div className="detail-item" key={key}>
                  <label htmlFor={`profile-${key}`}>{t(label)}</label>
                  {editing && editable ? (
                    <input
                      id={`profile-${key}`}
                      name={key}
                      value={student[key] || ''}
                      onChange={handleChange}
                      required={key === 'fullName'}
                      maxLength={key === 'fullName' ? 120 : 200}
                    />
                  ) : (
                    <p>{student[key] || t('Not available')}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="profile-actions">
              {editing ? (
                <>
                  <button className="primary-button" disabled={saving}>
                    {saving ? t('Saving...') : t('Save Changes')}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    {t('Cancel')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setEditing(true)}
                >
                  {t('Edit Profile')}
                </button>
              )}
            </div>
          </form>
        )}
      </main>
    </div>
  )
}

export default StudentProfile

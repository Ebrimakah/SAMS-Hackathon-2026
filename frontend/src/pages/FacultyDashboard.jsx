
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiRequest, getLoggedInUser } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function FacultyDashboard() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loggedInUser = getLoggedInUser()

  const staffFaculty = loggedInUser?.faculty

  // Retrieve applications belonging to this faculty
  useEffect(() => {
    async function fetchApplications() {
      if (!staffFaculty) {
        setError(
          'Your account does not have a faculty assigned. Please contact the administrator.'
        )
        setLoading(false)
        return
      }

      try {
        const data = await apiRequest('/api/applications')
        setApplications(data)

      } catch (err) {
        setError(err.message || 'Unable to connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    fetchApplications()
  }, [staffFaculty])

  // Application statistics
  const total = applications.length

  const pending = applications.filter(
    app => ['Submitted', 'Pending'].includes(app.status)
  ).length

  const forwarded = applications.filter(
    app => app.status === 'Forwarded to Administration'
  ).length

  const reviewed = applications.filter(
    app => app.status === 'Under Review'
  ).length

  // Display readable application types
  function getApplicationType(type) {
    const types = {
      leave: 'Leave of Absence',
      transcript: 'Academic Transcript',
      certificate: 'Student Certificate',
      other: 'Other Request'
    }

    return t(types[type?.toLowerCase()] || type || 'Not specified')
  }

  // Format submission date
  function formatDate(date) {
    if (!date) return t('Not available')

    const formattedDate = new Date(date)

    if (isNaN(formattedDate.getTime())) {
      return date
    }

    return formattedDate.toLocaleDateString(language === 'az' ? 'az-AZ' : 'en-US')
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem('loggedInUser')
    navigate('/login')
  }

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>

        <div className="sidebar-divider"></div>

        <nav>
          <SidebarLink to="/faculty-dashboard" icon="dashboard" className="active">
            {t('Dashboard')}
          </SidebarLink>

          <SidebarLink href="#applications" icon="applications">
            {t('Applications')}
          </SidebarLink>
        </nav>

        <SidebarLogoutButton onClick={handleLogout}>
          {t('Logout')}
        </SidebarLogoutButton>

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

      {/* Main Content */}
      <main className="dashboard-content">

        {/* Header */}
        <header className="dashboard-header">
          <div>
            <h1>{t('Faculty Staff Dashboard')}</h1>
            <p>{t('Review and manage student requests assigned to your faculty.')}</p>
          </div>

          <div className="student-info">
            <span>{t('Faculty Staff')}</span>
          </div>
        </header>

        {/* Assigned Faculty */}
        <section className="dashboard-overview">

          <h2>{t('Your Faculty')}</h2>

          <p>
            {staffFaculty || t('No faculty assigned to your account')}
          </p>

        </section>

        {/* Overview */}
        <section className="dashboard-overview">

          <h2>{t('Application Overview')}</h2>

          <div className="dashboard-cards">

            <div className="dashboard-card">
              <h3>{t('Total Applications')}</h3>
              <p>{total}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Pending')}</h3>
              <p>{pending}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Under Review')}</h3>
              <p>{reviewed}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Forwarded')}</h3>
              <p>{forwarded}</p>
            </div>

          </div>

        </section>

        {/* Applications Table */}
        <section
          id="applications"
          className="applications-section"
        >

          <h2>{t('Student Applications')}</h2>

          {loading && (
            <p>{t('Loading applications...')}</p>
          )}

          {error && (
            <p style={{ color: 'red' }} role="alert">
              {t(error)}
            </p>
          )}

          {!loading && !error && (

            <table>

              <thead>
                <tr>
                  <th>{t('Application ID')}</th>
                  <th>{t('Student Name')}</th>
                  <th>{t('Application Type')}</th>
                  <th>{t('Submission Date')}</th>
                  <th>{t('Status')}</th>
                  <th>{t('Action')}</th>
                </tr>
              </thead>

              <tbody>

                {applications.length > 0 ? (

                  applications.map(application => (

                    <tr key={application.id}>

                      <td>
                        <Link
                          to={`/application-details/${application.id}`}
                          className="application-link"
                        >
                          {application.applicationNumber || application.id}
                        </Link>
                      </td>

                      <td>{application.studentName}</td>

                      <td>
                        {getApplicationType(application.applicationType)}
                      </td>

                      <td>
                        {formatDate(application.submissionDate)}
                      </td>

                      <td>{t(application.status)}</td>

                      <td>
                        <Link
                          to={`/application-details/${application.id}`}
                          className="application-link"
                        >
                          {t('Review request')}
                        </Link>
                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="6">
                      {t('No applications assigned to your faculty.')}
                    </td>
                  </tr>

                )}

              </tbody>

            </table>

          )}

        </section>

      </main>
    </div>
  )
}

export default FacultyDashboard

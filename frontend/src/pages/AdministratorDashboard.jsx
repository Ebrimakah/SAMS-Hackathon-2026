
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiRequest } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function AdministratorDashboard() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    async function fetchApplications() {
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
  }, [])

  const forwardedApplications = applications.filter(
    app => app.forwardedToAdministration
  )

  // Calculate statistics
  const total = applications.length

  const pending = forwardedApplications.filter(
    app => app.status !== 'Completed'
  ).length

  const completed = applications.filter(
    app => app.status === 'Completed'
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
          <SidebarLink to="/admin-dashboard" icon="dashboard" className="active">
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
            <h1>{t('Administrator Dashboard')}</h1>
            <p>{t('Review, process and manage student applications.')}</p>
          </div>

          <div className="student-info">
            <span>{t('Administrator')}</span>
          </div>
        </header>

        {/* Overview */}
        <section className="dashboard-overview">

          <h2>{t('Application Overview')}</h2>

          <div className="dashboard-cards">

            <div className="dashboard-card">
              <h3>{t('Total Applications')}</h3>
              <p>{total}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Awaiting Decision')}</h3>
              <p>{pending}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Completed')}</h3>
              <p>{completed}</p>
            </div>

          </div>

        </section>

        {/* Applications Table */}
        <section
          id="applications"
          className="applications-section"
        >

          <h2>{t('Forwarded Student Applications')}</h2>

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

                {forwardedApplications.length > 0 ? (

                  forwardedApplications.map(application => (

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
                          {t('Process request')}
                        </Link>
                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="6">
                      {t('No forwarded applications awaiting a decision.')}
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

export default AdministratorDashboard


import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest, getLoggedInUser } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function StudentDashboard() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [faculties, setFaculties] = useState([])
  const [facultiesLoading, setFacultiesLoading] = useState(true)
  const [facultiesError, setFacultiesError] = useState('')

  // Get logged-in user information
  const loggedInUser = getLoggedInUser()

  // Fetch applications from Spring Boot backend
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

  useEffect(() => {
    apiRequest('/api/organization-units?type=FACULTY')
      .then(setFaculties)
      .catch(requestError => {
        setFacultiesError(requestError.message || 'Unable to load faculties.')
      })
      .finally(() => setFacultiesLoading(false))
  }, [])

  // Calculate application statistics
  const total = applications.length

  const submitted = applications.filter(app => app.status === 'Submitted').length

  const underReview = applications.filter(
    app => ['Under Review', 'Processing', 'Forwarded to Administration'].includes(app.status)
  ).length

  const awaitingInformation = applications.filter(
    app => app.status === 'Awaiting Student Information'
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

        {/* Branding */}
        <div className="sidebar-brand">
          <h2>S.A.M.S</h2>
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>

        <div className="sidebar-divider"></div>

        {/* Navigation */}
        <nav>
          <SidebarLink to="/student-dashboard" icon="dashboard" className="active">
            {t('Dashboard')}
          </SidebarLink>

          <SidebarLink to="/submit-application" icon="submit">
            {t('Submit Application')}
          </SidebarLink>

          <SidebarLink href="#applications" icon="applications">
            {t('My Applications')}
          </SidebarLink>

          <SidebarLink href="#faculties" icon="applications">
            {t('Faculties')}
          </SidebarLink>

          <SidebarLink to="/student-profile" icon="profile">
            {t('My Profile')}
          </SidebarLink>
        </nav>

        {/* Logout */}
        <SidebarLogoutButton onClick={handleLogout}>
          {t('Logout')}
        </SidebarLogoutButton>

        {/* University Logo */}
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
            <h1>{t('Student Dashboard')}</h1>
            <p>
              {t('Welcome back')}, {loggedInUser?.fullName || t('Student')}!{' '}
              {t('Manage your applications here.')}
            </p>
          </div>

          <div className="student-info">
            <span>{t('Student')}</span>
          </div>
        </header>

        {/* Overview */}
        <section id="overview" className="dashboard-overview">
          <h2>{t('Application Overview')}</h2>

          <div className="dashboard-cards">

            <div className="dashboard-card">
              <h3>{t('Total Applications')}</h3>
              <p>{total}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Submitted')}</h3>
              <p>{submitted}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Under Review / Processing')}</h3>
              <p>{underReview}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Awaiting Your Information')}</h3>
              <p>{awaitingInformation}</p>
            </div>

            <div className="dashboard-card">
              <h3>{t('Completed')}</h3>
              <p>{completed}</p>
            </div>

          </div>
        </section>

        <section id="faculties" className="faculty-directory">
          <div className="faculty-directory-header">
            <div>
              <h2>{t('Faculties of Baku State University')}</h2>
              <p>{t('Choose a faculty when submitting an application.')}</p>
            </div>
            <Link to="/submit-application" className="primary-button">
              {t('Submit Application')}
            </Link>
          </div>

          {facultiesLoading && (
            <p role="status">{t('Loading faculty list...')}</p>
          )}

          {facultiesError && (
            <p role="alert" className="faculty-directory-error">
              {t(facultiesError)}
            </p>
          )}

          {!facultiesLoading && !facultiesError && faculties.length === 0 && (
            <p>{t('No active faculties are currently available.')}</p>
          )}

          {!facultiesLoading && !facultiesError && faculties.length > 0 && (
            <ul className="faculty-list">
              {faculties.map(faculty => (
                <li key={faculty.id}>{t(faculty.name)}</li>
              ))}
            </ul>
          )}
        </section>

        {/* Applications */}
        <section id="applications" className="applications-section">
          <h2>{t('Recent Applications')}</h2>

          {loading && (
            <p>{t('Loading your applications...')}</p>
          )}

          {error && (
            <p style={{ color: 'red' }}>
              {t(error)}
            </p>
          )}

          {!loading && !error && (
            <table>
              <thead>
                <tr>
                  <th>{t('Application ID')}</th>
                  <th>{t('Application Type')}</th>
                  <th>{t('Submission Date')}</th>
                  <th>{t('Status')}</th>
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

                      <td>
                        {getApplicationType(application.applicationType)}
                      </td>

                      <td>
                        {formatDate(application.submissionDate)}
                      </td>

                      <td>{t(application.status)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">
                      {t('No applications submitted yet.')}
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

export default StudentDashboard

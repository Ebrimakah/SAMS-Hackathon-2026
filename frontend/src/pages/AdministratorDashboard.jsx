
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiRequest } from '../api'
import '../App.css'

function AdministratorDashboard() {
  const navigate = useNavigate()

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

    return types[type?.toLowerCase()] || type || 'Not specified'
  }

  // Format submission date
  function formatDate(date) {
    if (!date) return 'Not available'

    const formattedDate = new Date(date)

    if (isNaN(formattedDate.getTime())) {
      return date
    }

    return formattedDate.toLocaleDateString()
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
          <p>Application Forwarding and Tracking System</p>
        </div>

        <div className="sidebar-divider"></div>

        <nav>
          <Link to="/admin-dashboard" className="active">
            Dashboard
          </Link>

          <a href="#applications">
            Applications
          </a>
        </nav>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>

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

      {/* Main Content */}
      <main className="dashboard-content">

        {/* Header */}
        <header className="dashboard-header">
          <div>
            <h1>Administrator Dashboard</h1>
            <p>
              Review, process and manage student applications.
            </p>
          </div>

          <div className="student-info">
            <span>Administrator</span>
          </div>
        </header>

        {/* Overview */}
        <section className="dashboard-overview">

          <h2>Application Overview</h2>

          <div className="dashboard-cards">

            <div className="dashboard-card">
              <h3>Total Applications</h3>
              <p>{total}</p>
            </div>

            <div className="dashboard-card">
              <h3>Awaiting Decision</h3>
              <p>{pending}</p>
            </div>

            <div className="dashboard-card">
              <h3>Completed</h3>
              <p>{completed}</p>
            </div>

          </div>

        </section>

        {/* Applications Table */}
        <section
          id="applications"
          className="applications-section"
        >

          <h2>Forwarded Student Applications</h2>

          {loading && (
            <p>Loading applications...</p>
          )}

          {error && (
            <p style={{ color: 'red' }} role="alert">
              {error}
            </p>
          )}

          {!loading && !error && (

            <table>

              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Student Name</th>
                  <th>Application Type</th>
                  <th>Submission Date</th>
                  <th>Status</th>
                  <th>Action</th>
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

                      <td>{application.status}</td>

                      <td>
                        <Link
                          to={`/application-details/${application.id}`}
                          className="application-link"
                        >
                          Process request
                        </Link>
                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="6">
                      No forwarded applications awaiting a decision.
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

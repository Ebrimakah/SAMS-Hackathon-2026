
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../App.css'

function StudentDashboard() {
  const navigate = useNavigate()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Get logged-in user information
  const loggedInUser = JSON.parse(
    localStorage.getItem('loggedInUser') || 'null'
  )

  // Fetch applications from Spring Boot backend
  useEffect(() => {
    async function fetchApplications() {
      try {
        const response = await fetch(
          'http://localhost:8081/api/applications'
        )

        if (!response.ok) {
          throw new Error('Unable to retrieve applications.')
        }

        const data = await response.json()

        // Display only applications belonging to this student
        const studentApplications = data.filter(
          application =>
            application.studentName?.toLowerCase() ===
            loggedInUser?.fullName?.toLowerCase()
        )

        setApplications(studentApplications)

      } catch (err) {
        setError(err.message || 'Unable to connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    fetchApplications()
  }, [loggedInUser?.fullName])

  // Calculate application statistics
  const total = applications.length

  const pending = applications.filter(
    app =>
      ['Submitted', 'Pending', 'Forwarded', 'Under Review']
        .includes(app.status)
  ).length

  const completed = applications.filter(
    app =>
      ['Approved', 'Rejected', 'Completed']
        .includes(app.status)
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

        {/* Branding */}
        <div className="sidebar-brand">
          <h2>S.A.M.S</h2>
          <p>Student Application Management System</p>
        </div>

        <div className="sidebar-divider"></div>

        {/* Navigation */}
        <nav>
          <Link to="/student-dashboard" className="active">
            Dashboard
          </Link>

          <Link to="/submit-application">
            Submit Application
          </Link>

          <a href="#applications">
            My Applications
          </a>

          <Link to="/student-profile">
            My Profile
          </Link>
        </nav>

        {/* Logout */}
        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>

        {/* University Logo */}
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
            <h1>Student Dashboard</h1>
            <p>
              Welcome back, {loggedInUser?.fullName || 'Student'}!
              Manage your applications here.
            </p>
          </div>

          <div className="student-info">
            <span>Student</span>
          </div>
        </header>

        {/* Overview */}
        <section id="overview" className="dashboard-overview">
          <h2>Application Overview</h2>

          <div className="dashboard-cards">

            <div className="dashboard-card">
              <h3>Total Applications</h3>
              <p>{total}</p>
            </div>

            <div className="dashboard-card">
              <h3>Pending</h3>
              <p>{pending}</p>
            </div>

            <div className="dashboard-card">
              <h3>Completed</h3>
              <p>{completed}</p>
            </div>

          </div>
        </section>

        {/* Applications */}
        <section id="applications" className="applications-section">
          <h2>Recent Applications</h2>

          {loading && (
            <p>Loading your applications...</p>
          )}

          {error && (
            <p style={{ color: 'red' }}>
              {error}
            </p>
          )}

          {!loading && !error && (
            <table>
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Application Type</th>
                  <th>Submission Date</th>
                  <th>Status</th>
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

                      <td>{application.status}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">
                      No applications submitted yet.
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

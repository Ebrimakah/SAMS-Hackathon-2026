
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import '../App.css'

function FacultyDashboard() {
  const navigate = useNavigate()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [forwardingId, setForwardingId] = useState(null)

  // Get the logged-in faculty staff member
  const loggedInUser = JSON.parse(
    localStorage.getItem('loggedInUser') || 'null'
  )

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
        const response = await fetch(
          `http://localhost:8081/api/applications/faculty/${encodeURIComponent(staffFaculty)}`
        )

        if (!response.ok) {
          throw new Error('Unable to retrieve faculty applications.')
        }

        const data = await response.json()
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
    app => app.status === 'Forwarded'
  ).length

  const reviewed = applications.filter(
    app => app.status === 'Under Review'
  ).length

  // Forward application to Administration
  async function forwardApplication(id) {
    setForwardingId(id)
    setError('')
    setActionMessage('')

    try {
      const response = await fetch(
        `http://localhost:8081/api/applications/${id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            status: 'Forwarded'
          })
        }
      )

      if (!response.ok) {
        throw new Error('Unable to forward this application.')
      }

      const updatedApplication = await response.json()

      setApplications(previousApplications =>
        previousApplications.map(app =>
          app.id === id ? updatedApplication : app
        )
      )

      setActionMessage(
        `Application ${id} forwarded to Administration successfully!`
      )

    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setForwardingId(null)
    }
  }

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
          <p>Student Application Management System</p>
        </div>

        <div className="sidebar-divider"></div>

        <nav>
          <Link to="/faculty-dashboard" className="active">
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
            <h1>Faculty Staff Dashboard</h1>
            <p>Review and manage student requests assigned to your faculty.</p>
          </div>

          <div className="student-info">
            <span>Faculty Staff</span>
          </div>
        </header>

        {/* Assigned Faculty */}
        <section className="dashboard-overview">

          <h2>Your Faculty</h2>

          <p>
            {staffFaculty || 'No faculty assigned to your account'}
          </p>

        </section>

        {/* Overview */}
        <section className="dashboard-overview">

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
              <h3>Under Review</h3>
              <p>{reviewed}</p>
            </div>

            <div className="dashboard-card">
              <h3>Forwarded</h3>
              <p>{forwarded}</p>
            </div>

          </div>

        </section>

        {/* Applications Table */}
        <section
          id="applications"
          className="applications-section"
        >

          <h2>Student Applications</h2>

          {loading && (
            <p>Loading applications...</p>
          )}

          {error && (
            <p style={{ color: 'red' }} role="alert">
              {error}
            </p>
          )}

          {actionMessage && (
            <p style={{ color: 'green' }}>
              {actionMessage}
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

                      <td>{application.status}</td>

                      <td>

                        {['Submitted', 'Pending', 'Under Review'].includes(
                          application.status
                        ) ? (

                          <button
                            className="primary-button"
                            onClick={() =>
                              forwardApplication(application.id)
                            }
                            disabled={forwardingId === application.id}
                          >
                            {forwardingId === application.id
                              ? 'Forwarding...'
                              : 'Forward to Administration'}
                          </button>

                        ) : (

                          <span>
                            {application.status === 'Forwarded'
                              ? 'Forwarded'
                              : 'Processed'}
                          </span>

                        )}

                      </td>

                    </tr>

                  ))

                ) : (

                  <tr>
                    <td colSpan="6">
                      No applications assigned to your faculty.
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

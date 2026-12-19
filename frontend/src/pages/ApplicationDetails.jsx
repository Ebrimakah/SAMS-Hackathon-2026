
import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import '../App.css'

function ApplicationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Get logged-in student
  const loggedInUser = JSON.parse(
    localStorage.getItem('loggedInUser') || 'null'
  )

  // Retrieve application from Spring Boot backend
  useEffect(() => {
    async function fetchApplication() {
      try {
        const response = await fetch(
          `http://localhost:8081/api/applications/${id}`
        )

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'Application not found.'
              : 'Unable to retrieve application details.'
          )
        }

        const data = await response.json()

        // Only allow the matching student to view this application
        if (
          data.studentName?.toLowerCase() !==
          loggedInUser?.fullName?.toLowerCase()
        ) {
          throw new Error('You cannot access this application.')
        }

        setApplication(data)

      } catch (err) {
        setError(err.message || 'Unable to connect to the server.')
      } finally {
        setLoading(false)
      }
    }

    fetchApplication()
  }, [id, loggedInUser?.fullName])

  // Format submission date
  function formatDate(date) {
    if (!date) return 'Not available'

    const formattedDate = new Date(date)

    if (isNaN(formattedDate.getTime())) {
      return date
    }

    return formattedDate.toLocaleString()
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
          <Link to="/student-dashboard">
            Dashboard
          </Link>

          <Link to="/submit-application">
            Submit Application
          </Link>

          <Link to="/student-dashboard#applications" className="active">
            My Applications
          </Link>

          <Link to="/student-profile">
            My Profile
          </Link>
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

        <header className="dashboard-header">
          <div>
            <h1>Application Details</h1>
            <p>
              View information about your submitted application.
            </p>
          </div>
        </header>

        {/* Loading */}
        {loading && (
          <p>Loading application details...</p>
        )}

        {/* Error */}
        {error && (
          <div className="application-details-card">
            <h2>Unable to Display Application</h2>

            <p style={{ color: 'red' }}>
              {error}
            </p>

            <button
              className="primary-button"
              onClick={() => navigate('/student-dashboard')}
            >
              Back to Dashboard
            </button>
          </div>
        )}

        {/* Application Details */}
        {!loading && !error && application && (
          <div className="application-details-card">

            <div className="details-header">
              <div>
                <h2>{application.subject}</h2>

                <p>
                  {application.applicationNumber || `ID: ${application.id}`}
                </p>
              </div>

              <span className="status-badge">
                {application.status}
              </span>
            </div>

            <div className="details-grid">

              <div className="detail-item">
                <label>Application Type</label>

                <p>
                  {getApplicationType(application.applicationType)}
                </p>
              </div>

              <div className="detail-item">
                <label>Submission Date</label>

                <p>
                  {formatDate(application.submissionDate)}
                </p>
              </div>

              <div className="detail-item">
                <label>Student Name</label>

                <p>{application.studentName}</p>
              </div>

              <div className="detail-item">
                <label>Current Status</label>

                <p>{application.status}</p>
              </div>

            </div>

            <div className="detail-description">
              <label>Application Description</label>

              <p>{application.description}</p>
            </div>

            <button
              className="primary-button"
              onClick={() => navigate('/student-dashboard')}
            >
              Back to Dashboard
            </button>

          </div>
        )}

      </main>
    </div>
  )
}

export default ApplicationDetails

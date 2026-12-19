
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import '../App.css'

function FacultyDashboard() {
  const navigate = useNavigate()

  // Get applications saved in browser storage
  const [applications, setApplications] = useState(() =>
    JSON.parse(localStorage.getItem('applications') || '[]')
  )

  // Calculate application statistics
  const total = applications.length

  const pending = applications.filter(
    app => app.status === 'Submitted' || app.status === 'Pending'
  ).length

  const forwarded = applications.filter(
    app => app.status === 'Forwarded'
  ).length

  const reviewed = applications.filter(
    app => app.status === 'Under Review'
  ).length

  // Forward application to Administration
  function forwardApplication(id) {
    const updatedApplications = applications.map(app =>
      app.id === id
        ? { ...app, status: 'Forwarded' }
        : app
    )

    setApplications(updatedApplications)

    localStorage.setItem(
      'applications',
      JSON.stringify(updatedApplications)
    )

    alert('Application forwarded to Administration successfully!')
  }

  // Display readable application types
  function getApplicationType(type) {
    const types = {
      leave: 'Leave of Absence',
      transcript: 'Academic Transcript',
      certificate: 'Student Certificate',
      other: 'Other Request'
    }

    return types[type] || type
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
          <Link to="/faculty-dashboard" className="active">Dashboard</Link>
          <Link to="/faculty-dashboard">Applications</Link>
        </nav>

        <button
          className="logout-button"
          onClick={() => navigate('/login')}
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
            <p>Review and manage student applications.</p>
          </div>

          <div className="student-info">
            <span>Faculty Staff</span>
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
        <section className="applications-section">
          <h2>Student Applications</h2>

          <table>
            <thead>
              <tr>
                <th>Application ID</th>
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
                        {application.id}
                      </Link>
                    </td>

                    <td>{getApplicationType(application.type)}</td>
                    <td>{application.submissionDate}</td>
                    <td>{application.status}</td>

                    <td>
                      {['Submitted', 'Pending', 'Under Review'].includes(application.status) ? (
                        <button
                          className="primary-button"
                          onClick={() => forwardApplication(application.id)}
                        >
                          Forward
                        </button>
                      ) : (
                        <span>Processed</span>
                      )}
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5">
                    No student applications available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

        </section>

      </main>
    </div>
  )
}

export default FacultyDashboard

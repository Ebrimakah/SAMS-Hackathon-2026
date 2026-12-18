
import { useState } from 'react'
import { Link } from 'react-router-dom'
import '../App.css'

function StudentDashboard() {

  // Get applications saved in browser storage
  const [applications] = useState(() =>
    JSON.parse(localStorage.getItem('applications') || '[]')
  )

  // Calculate application statistics
  const total = applications.length

  const pending = applications.filter(
    app => !['Approved', 'Rejected', 'Completed'].includes(app.status)
  ).length

  const approved = applications.filter(
    app => app.status === 'Approved'
  ).length

  const rejected = applications.filter(
    app => app.status === 'Rejected'
  ).length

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

        {/* Branding */}
        <div className="sidebar-brand">
          <h2>S.A.M.S</h2>
          <p>Student Application Management System</p>
        </div>

        <div className="sidebar-divider"></div>

        {/* Navigation */}
        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/submit-application">Submit Application</Link>
          <a href="#applications">My Applications</a>
          <Link to="/student-profile">My Profile</Link>
        </nav>

        {/* Logout */}
        <button
          className="logout-button"
          onClick={() => window.location.href = '/login'}
        >
          Logout
        </button>

        {/* University Logo at Bottom */}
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
            <p>Welcome back! Manage your applications here.</p>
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
              <h3>Approved</h3>
              <p>{approved}</p>
            </div>

            <div className="dashboard-card">
              <h3>Rejected</h3>
              <p>{rejected}</p>
            </div>

          </div>
        </section>

        {/* Applications */}
        <section id="applications" className="applications-section">
          <h2>Recent Applications</h2>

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
                        {application.id}
                      </Link>
                    </td>

                    <td>{getApplicationType(application.type)}</td>
                    <td>{application.submissionDate}</td>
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
        </section>

      </main>
    </div>
  )
}

export default StudentDashboard

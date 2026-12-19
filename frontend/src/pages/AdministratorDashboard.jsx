
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import '../App.css'

function AdministratorDashboard() {
  const navigate = useNavigate()

  // Get applications saved in browser storage
  const [applications, setApplications] = useState(() =>
    JSON.parse(localStorage.getItem('applications') || '[]')
  )

  // Calculate application statistics
  const total = applications.length

  const pending = applications.filter(
    app =>
      app.status === 'Submitted' ||
      app.status === 'Pending' ||
      app.status === 'Forwarded' ||
      app.status === 'Under Review'
  ).length

  const approved = applications.filter(
    app => app.status === 'Approved'
  ).length

  const rejected = applications.filter(
    app => app.status === 'Rejected'
  ).length

  // Update application status
  function updateApplicationStatus(id, newStatus) {
    const updatedApplications = applications.map(app =>
      app.id === id
        ? { ...app, status: newStatus }
        : app
    )

    setApplications(updatedApplications)

    localStorage.setItem(
      'applications',
      JSON.stringify(updatedApplications)
    )

    alert(`Application ${newStatus.toLowerCase()} successfully!`)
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
          <Link to="/admin-dashboard">Dashboard</Link>
          <Link to="/admin-dashboard">Applications</Link>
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
            <h1>Administrator Dashboard</h1>
            <p>Review, process and manage student applications.</p>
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

                    <td>
                      {getApplicationType(application.type)}
                    </td>

                    <td>{application.submissionDate}</td>

                    <td>{application.status}</td>

                    <td>
                      {['Submitted', 'Pending', 'Forwarded', 'Under Review'].includes(application.status) ? (
                        <div style={{
                          display: 'flex',
                          gap: '6px',
                          flexWrap: 'wrap'
                        }}>

                          <button
                            className="primary-button"
                            onClick={() =>
                              updateApplicationStatus(
                                application.id,
                                'Approved'
                              )
                            }
                          >
                            Approve
                          </button>

                          <button
                            className="primary-button"
                            style={{
                              backgroundColor: '#dc2626',
                              borderColor: '#dc2626'
                            }}
                            onClick={() =>
                              updateApplicationStatus(
                                application.id,
                                'Rejected'
                              )
                            }
                          >
                            Reject
                          </button>

                        </div>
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

export default AdministratorDashboard

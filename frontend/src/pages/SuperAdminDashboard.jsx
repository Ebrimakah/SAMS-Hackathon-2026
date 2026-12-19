
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import '../App.css'

function SuperAdminDashboard() {
  const navigate = useNavigate()

  // Load applications from localStorage
  const [applications] = useState(() =>
    JSON.parse(localStorage.getItem('applications') || '[]')
  )

  // Load registered users from localStorage
  const [users] = useState(() =>
    JSON.parse(localStorage.getItem('users') || '[]')
  )

  // Application statistics
  const totalApplications = applications.length

  const pendingApplications = applications.filter(application =>
    ['Submitted', 'Pending', 'Forwarded', 'Under Review'].includes(application.status)
  ).length

  const approvedApplications = applications.filter(
    application => application.status === 'Approved'
  ).length

  const rejectedApplications = applications.filter(
    application => application.status === 'Rejected'
  ).length

  // Logout
  const handleLogout = () => {
    navigate('/login')
  }

  return (
    <div className="dashboard-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        {/* BRANDING */}
        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>Student Application Management System</p>
        </div>

        {/* TOP WHITE HORIZONTAL LINE */}
        <div className="sidebar-divider"></div>

        {/* NAVIGATION */}
        <nav>
          <Link to="/super-admin-dashboard" className="active">
            Dashboard
          </Link>

          <a href="#users">User Management</a>
          <a href="#roles">Role Management</a>
          <a href="#faculties">Faculty Management</a>
          <a href="#applications">Application Monitoring</a>
          <a href="#settings">System Settings</a>
        </nav>

        {/* LOGOUT BUTTON */}
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>

        {/* WHITE HORIZONTAL LINE BELOW LOGOUT */}
        <div className="sidebar-divider"></div>

        {/* UNIVERSITY LOGO */}
        <div className="university-logo-container">
          <img
            src="/bsu-logo.png.png"
            alt="Baku State University Logo"
            className="university-logo"
          />

          <p>Baku State University</p>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <header className="dashboard-header">
          <div>
            <h1>Super Administrator Dashboard</h1>
            <p>Manage and monitor the entire S.A.M.S. platform.</p>
          </div>

          <div className="admin-info">
            <strong>Super Administrator</strong>
          </div>
        </header>

        {/* STATISTICS */}
        <section className="dashboard-stats">

          <div className="stat-card">
            <h3>Total Users</h3>
            <p>{users.length}</p>
          </div>

          <div className="stat-card">
            <h3>Total Applications</h3>
            <p>{totalApplications}</p>
          </div>

          <div className="stat-card">
            <h3>Pending Applications</h3>
            <p>{pendingApplications}</p>
          </div>

          <div className="stat-card">
            <h3>Approved Applications</h3>
            <p>{approvedApplications}</p>
          </div>

          <div className="stat-card">
            <h3>Rejected Applications</h3>
            <p>{rejectedApplications}</p>
          </div>

        </section>

        {/* APPLICATION MONITORING */}
        <section className="dashboard-section" id="applications">

          <h2>Application Monitoring</h2>
          <p>Monitor applications submitted across the system.</p>

          <div className="table-container">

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

                      <td>{application.type}</td>
                      <td>{application.submissionDate}</td>
                      <td>{application.status}</td>

                      <td>
                        <Link
                          to={`/application-details/${application.id}`}
                          className="application-link"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">
                      No applications available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

          </div>
        </section>

        {/* USER MANAGEMENT */}
        <section className="dashboard-section" id="users">
          <h2>User Management</h2>
          <p>Total registered users: {users.length}</p>
          <p>Manage student, faculty staff and administrator accounts.</p>
        </section>

        {/* ROLE MANAGEMENT */}
        <section className="dashboard-section" id="roles">
          <h2>Role Management</h2>
          <p>Manage user access levels and system permissions.</p>
        </section>

        {/* FACULTY MANAGEMENT */}
        <section className="dashboard-section" id="faculties">
          <h2>Faculty Management</h2>
          <p>Manage university faculties and their departments.</p>
        </section>

        {/* SYSTEM SETTINGS */}
        <section className="dashboard-section" id="settings">
          <h2>System Settings</h2>
          <p>Manage general system configurations.</p>
        </section>

      </main>
    </div>
  )
}

export default SuperAdminDashboard

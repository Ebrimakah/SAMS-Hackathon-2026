import { useParams, useNavigate, Link } from 'react-router-dom'
import '../App.css'

function ApplicationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Get applications from localStorage
  const applications = JSON.parse(
    localStorage.getItem('applications') || '[]'
  )

  // Find the selected application
  const application = applications.find(
    app => app.id === id
  )

  // If application does not exist
  if (!application) {
    return (
      <div className="dashboard">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <h2>S.A.M.S.</h2>
            <p>Student Application Management System</p>
          </div>
          <div className="sidebar-divider"></div>
          <nav>
            <Link to="/student-dashboard">Dashboard</Link>
            <Link to="/submit-application">Submit Application</Link>
            <Link to="/student-dashboard#applications">My Applications</Link>
            <Link to="/student-profile">My Profile</Link>
          </nav>
          <button className="logout-button" onClick={() => navigate('/login')}>
            Logout
          </button>
        </aside>
        <main className="dashboard-content">
          <h2>Application Not Found</h2>
          <p>The application you are looking for does not exist.</p>
          <button
            className="primary-button"
            onClick={() => navigate('/student-dashboard')}
          >
            Back to Dashboard
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>Student Application Management System</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>
          <Link to="/student-dashboard">Dashboard</Link>
          <Link to="/submit-application">Submit Application</Link>
          <Link to="/student-dashboard#applications" className="active">My Applications</Link>
          <Link to="/student-profile">My Profile</Link>
        </nav>
        <button className="logout-button" onClick={() => navigate('/login')}>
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

      <main className="dashboard-content">
        <div className="dashboard-header">
          <div>
            <h1>Application Details</h1>
            <p>View information about your submitted application.</p>
          </div>
        </div>

        <div className="application-details-card">

        <div className="details-header">
          <div>
            <h2>{application.subject}</h2>
            <p>{application.id}</p>
          </div>

          <span className="status-badge">
            {application.status}
          </span>
        </div>

        <div className="details-grid">

          <div className="detail-item">
            <label>Application Type</label>
            <p>{application.type}</p>
          </div>

          <div className="detail-item">
            <label>Submission Date</label>
            <p>{application.submissionDate}</p>
          </div>

          <div className="detail-item">
            <label>Attached Document</label>
            <p>{application.documentName}</p>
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
      </main>
    </div>
  )
}

export default ApplicationDetails
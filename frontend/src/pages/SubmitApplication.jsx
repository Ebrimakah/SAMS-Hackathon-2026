import '../App.css'
import { useNavigate } from 'react-router-dom'

function SubmitApplication() {
  const navigate = useNavigate()

  // Handle application submission
  function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const newApplication = {
      id: `APP-${Date.now()}`,
      type: formData.get('applicationType'),
      subject: formData.get('subject'),
      description: formData.get('description'),
      documentName: formData.get('document')?.name || 'No document attached',
      submissionDate: new Date().toLocaleDateString(),
      status: 'Submitted'
    }

    // Get existing applications
    const applications = JSON.parse(
      localStorage.getItem('applications') || '[]'
    )

    // Add the new application
    applications.push(newApplication)

    // Save applications in browser storage
    localStorage.setItem('applications', JSON.stringify(applications))

    alert('Application submitted successfully!')

    // Return to Student Dashboard
    navigate('/student-dashboard')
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
          <a href="/student-dashboard">Dashboard</a>
          <a href="/submit-application" className="active">Submit Application</a>
          <a href="/student-dashboard#applications">My Applications</a>
          <a href="/student-profile">My Profile</a>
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
            <h1>Submit Application</h1>
            <p>Complete the form below to submit a new application.</p>
          </div>
        </header>

        {/* Application Form */}
        <section className="application-form-section">
          <h2>Application Details</h2>

          <form className="application-form" onSubmit={handleSubmit}>

            {/* Application Type */}
            <div className="form-group">
              <label htmlFor="applicationType">Application Type</label>

              <select
                id="applicationType"
                name="applicationType"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select application type
                </option>
                <option value="leave">Leave of Absence</option>
                <option value="transcript">Academic Transcript</option>
                <option value="certificate">Student Certificate</option>
                <option value="other">Other Request</option>
              </select>
            </div>

            {/* Subject */}
            <div className="form-group">
              <label htmlFor="subject">Subject</label>

              <input
                type="text"
                id="subject"
                name="subject"
                placeholder="Enter application subject"
                required
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label htmlFor="description">Application Description</label>

              <textarea
                id="description"
                name="description"
                rows="5"
                placeholder="Explain the reason for your application"
                required
              ></textarea>
            </div>

            {/* Supporting Document */}
            <div className="form-group">
              <label htmlFor="document">Supporting Document</label>

              <input
                type="file"
                id="document"
                name="document"
                accept=".pdf,.doc,.docx"
              />

              <small>Accepted formats: PDF, DOC, DOCX.</small>
            </div>

            {/* Submit Button */}
            <button type="submit" className="primary-button">
              Submit Application
            </button>

          </form>
        </section>

      </main>
    </div>
  )
}

export default SubmitApplication

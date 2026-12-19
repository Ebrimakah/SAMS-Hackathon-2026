
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import '../App.css'

function SubmitApplication() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const faculties = [
    'Faculty of Applied Mathematics and Cybernetics',
    'Faculty of Biology',
    'Faculty of Chemistry',
    'Faculty of Ecology and Soil Science',
    'Faculty of Geography',
    'Faculty of Geology',
    'Faculty of History',
    'Faculty of International Relations and Economy',
    'Faculty of Journalism',
    'Faculty of Law',
    'Faculty of Library Science and Information',
    'Faculty of Mechanics and Mathematics',
    'Faculty of Oriental Studies',
    'Faculty of Philology',
    'Faculty of Physics',
    'Faculty of Social Science and Psychology'
  ]

  async function handleSubmit(event) {
    event.preventDefault()

    setLoading(true)
    setError('')

    const formData = new FormData(event.currentTarget)

    const loggedInUser = JSON.parse(
      localStorage.getItem('loggedInUser') || 'null'
    )

    if (!loggedInUser) {
      setError('Please log in before submitting an application.')
      setLoading(false)
      return
    }

    const newApplication = {
      studentName: loggedInUser.fullName,
      applicationType: formData.get('applicationType'),
      faculty: formData.get('faculty'),
      subject: formData.get('subject'),
      description: formData.get('description')
    }

    try {
      const response = await fetch(
        'http://localhost:8081/api/applications',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newApplication)
        }
      )

      const responseText = await response.text()

      let data

      try {
        data = JSON.parse(responseText)
      } catch {
        data = responseText
      }

      if (!response.ok) {
        throw new Error(
          typeof data === 'string'
            ? data
            : data.message || 'Application submission failed.'
        )
      }

      alert('Application submitted successfully!')

      navigate('/student-dashboard')

    } catch (err) {
      setError(
        err.message || 'Unable to connect to the server.'
      )
    } finally {
      setLoading(false)
    }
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

          <Link
            to="/submit-application"
            className="active"
          >
            Submit Application
          </Link>

          <Link to="/student-dashboard#applications">
            My Applications
          </Link>

          <Link to="/student-profile">
            My Profile
          </Link>
        </nav>

        <button
          className="logout-button"
          onClick={() => {
            localStorage.removeItem('loggedInUser')
            navigate('/login')
          }}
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

      <main className="dashboard-content">

        <header className="dashboard-header">
          <div>
            <h1>Submit Application</h1>
            <p>
              Submit your request to the appropriate faculty.
            </p>
          </div>
        </header>

        <section className="application-form-section">

          <h2>Application Details</h2>

          <form
            className="application-form"
            onSubmit={handleSubmit}
          >

            <div className="form-group">

              <label htmlFor="applicationType">
                Application Type
              </label>

              <select
                id="applicationType"
                name="applicationType"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select application type
                </option>

                <option value="leave">
                  Leave of Absence
                </option>

                <option value="transcript">
                  Academic Transcript
                </option>

                <option value="certificate">
                  Student Certificate
                </option>

                <option value="other">
                  Other Request
                </option>

              </select>

            </div>

            <div className="form-group">

              <label htmlFor="faculty">
                Select Your Faculty
              </label>

              <select
                id="faculty"
                name="faculty"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  Select your faculty
                </option>

                {faculties.map((faculty) => (
                  <option
                    key={faculty}
                    value={faculty}
                  >
                    {faculty}
                  </option>
                ))}

              </select>

            </div>

            <div className="form-group">

              <label htmlFor="subject">
                Subject
              </label>

              <input
                type="text"
                id="subject"
                name="subject"
                placeholder="Enter application subject"
                required
              />

            </div>

            <div className="form-group">

              <label htmlFor="description">
                Application Description
              </label>

              <textarea
                id="description"
                name="description"
                rows="5"
                placeholder="Explain the reason for your request"
                required
              ></textarea>

            </div>

            <div className="form-group">

              <label htmlFor="document">
                Supporting Document
              </label>

              <input
                type="file"
                id="document"
                name="document"
                accept=".pdf,.doc,.docx"
              />

              <small>
                Accepted formats: PDF, DOC, DOCX.
                File upload will be connected to the backend
                in a later development step.
              </small>

            </div>

            {error && (
              <p style={{ color: 'red' }} role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading
                ? 'Submitting...'
                : 'Submit Application'}
            </button>

          </form>

        </section>

      </main>

    </div>
  )
}

export default SubmitApplication

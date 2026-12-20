
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, getLoggedInUser } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function SubmitApplication() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const loggedInUser = getLoggedInUser()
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

    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: formData
      })

      alert(t('Application submitted successfully!'))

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
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>

        <div className="sidebar-divider"></div>

        <nav>
          <SidebarLink to="/student-dashboard" icon="dashboard">
            {t('Dashboard')}
          </SidebarLink>

          <SidebarLink
            to="/submit-application"
            icon="submit"
            className="active"
          >
            {t('Submit Application')}
          </SidebarLink>

          <SidebarLink to="/student-dashboard#applications" icon="applications">
            {t('My Applications')}
          </SidebarLink>

          <SidebarLink to="/student-profile" icon="profile">
            {t('My Profile')}
          </SidebarLink>

        </nav>

        <SidebarLogoutButton onClick={() => {
            localStorage.removeItem('loggedInUser')
            navigate('/login')
          }}>
          {t('Logout')}
        </SidebarLogoutButton>

        <div className="university-logo-container">

          <div className="sidebar-divider"></div>

          <img
            src="/bsu-logo.png.png"
            alt={t('Baku State University')}
            className="university-logo"
          />

          <p>{t('Baku State University')}</p>

          <div className="sidebar-divider"></div>

        </div>

      </aside>

      <main className="dashboard-content">

        <header className="dashboard-header">
          <div>
            <h1>{t('Submit Application')}</h1>
            <p>{t('Choose your faculty to route your request directly to its staff. Faculty staff can complete it or forward it to Administration.')}</p>
          </div>
        </header>

        <section className="application-form-section">

          <h2>{t('Application Details')}</h2>

          <form
            className="application-form"
            onSubmit={handleSubmit}
          >

            <div className="form-group">

              <label htmlFor="applicationType">
                {t('Application Type')}
              </label>

              <select
                id="applicationType"
                name="applicationType"
                required
                defaultValue=""
              >
                <option value="" disabled>
                  {t('Select application type')}
                </option>

                <option value="leave">
                  {t('Leave of Absence')}
                </option>

                <option value="transcript">
                  {t('Academic Transcript')}
                </option>

                <option value="certificate">
                  {t('Student Certificate')}
                </option>

                <option value="other">
                  {t('Other Request')}
                </option>

              </select>

            </div>

            <div className="form-group">

              <label htmlFor="faculty">
                {t('Select Your Faculty')}
              </label>

              <select
                id="faculty"
                name="faculty"
                required
                defaultValue={loggedInUser?.faculty || ''}
              >
                <option value="" disabled>
                  {t('Select your faculty')}
                </option>

                {faculties.map((faculty) => (
                  <option
                    key={faculty}
                    value={faculty}
                  >
                    {t(faculty)}
                  </option>
                ))}

              </select>

            </div>

            <div className="form-group">

              <label htmlFor="subject">
                {t('Subject')}
              </label>

              <input
                type="text"
                id="subject"
                name="subject"
                placeholder={t('Enter application subject')}
                required
              />

            </div>

            <div className="form-group">

              <label htmlFor="description">
                {t('Application Description')}
              </label>

              <textarea
                id="description"
                name="description"
                rows="5"
                placeholder={t('Explain the reason for your request')}
                required
              ></textarea>

            </div>

            <div className="form-group">

              <label htmlFor="document">
                {t('Supporting Document')}
              </label>

              <input
                type="file"
                id="document"
                name="supportingDocument"
                accept=".pdf,.doc,.docx"
              />

              <small>
                {t('Your request is sent to the selected faculty first. Accepted formats:')}
                {' '}PDF, DOC, DOCX. {t('Maximum size: 10 MB.')}
              </small>

            </div>

            {error && (
              <p style={{ color: 'red' }} role="alert">
                {t(error)}
              </p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading
                ? t('Submitting...')
                : t('Submit Application')}
            </button>

          </form>

        </section>

      </main>

    </div>
  )
}

export default SubmitApplication

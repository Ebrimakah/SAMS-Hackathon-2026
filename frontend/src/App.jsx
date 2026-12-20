
import SuperAdminDashboard from './pages/SuperAdminDashboard'
import AdministratorDashboard from './pages/AdministratorDashboard'
import FacultyDashboard from './pages/FacultyDashboard'
import StudentProfile from './pages/StudentProfile'
import ApplicationDetails from './pages/ApplicationDetails'
import SubmitApplication from './pages/SubmitApplication'
import StudentDashboard from './pages/StudentDashboard'
import Login from './pages/Login'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import { getLoggedInUser, normalizeRole } from './api'
import { LanguageProvider } from './i18n'
import useLanguage from './useLanguage'
import LanguageSwitcher from './LanguageSwitcher'
import FAQAssistant from './components/FAQAssistant'
import './App.css'

function ProtectedRoute({ roles, children }) {
  const user = getLoggedInUser()
  if (!user?.accessToken) return <Navigate to="/login" replace />

  const role = normalizeRole(user.role)
  if (roles && !roles.includes(role)) {
    const destinations = {
      STUDENT: '/student-dashboard',
      FACULTY_STAFF: '/faculty-dashboard',
      ADMINISTRATOR: '/admin-dashboard',
      SUPER_ADMIN: '/super-admin-dashboard'
    }
    return <Navigate to={destinations[role] || '/login'} replace />
  }

  return children
}

function Home() {
  const { t } = useLanguage()

  return (
    <>
      <FAQAssistant />
      {/* Navigation */}
      <nav className="navbar">
        <div className="logo bdu-brand" aria-label={t('Baku State University')}>
          <span className="bdu-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="m3 8 9-5 9 5" />
              <path d="M4 9h16M5 19h14M7 10v8M12 10v8M17 10v8M3 21h18" />
            </svg>
          </span>
          <span className="bdu-brand-copy">
            <span className="bdu-brand-acronym">BDU</span>
            <span className="bdu-brand-subtitle">{t('Baku State University')}</span>
          </span>
        </div>

        <ul className="nav-links">
          <li><a href="#home">{t('Home')}</a></li>
          <li><a href="#about">{t('About')}</a></li>
          <li><a href="#services">{t('Services')}</a></li>
          <li><a href="#contact">{t('Contact')}</a></li>
        </ul>

        <Link to="/login" className="primary-button">
          {t('Login')}
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="hero-section" id="home">
        <h1>{t('Application Forwarding and Tracking System')}</h1>

        <p>
          {t('A centralised platform for submitting, reviewing, processing and tracking student applications within the university.')}
        </p>

        <Link to="/login" className="primary-button">
          {t('Access Portal')}
        </Link>
      </section>

      {/* About Section */}
      <section className="features" id="about">
        <h2>{t('About the System')}</h2>

        <p>
          {t('The Application Forwarding and Tracking System provides an organised process for routing student requests to the appropriate faculty first, then to central Administration when needed. Students can track progress, receive feedback, and download completed documents online.')}
        </p>
      </section>

      {/* Services Section */}
      <section className="features" id="services">
        <h2>{t('System Services')}</h2>

        <div className="feature-grid">
          <div className="feature-card">
            <h3>{t('Application Submission')}</h3>
            <p>{t('Students can submit applications and upload the required supporting documents.')}</p>
          </div>

          <div className="feature-card">
            <h3>{t('Application Review')}</h3>
            <p>{t('Faculty staff can review applications and forward them to the relevant office.')}</p>
          </div>

          <div className="feature-card">
            <h3>{t('Application Tracking')}</h3>
            <p>{t('Students can check the current status of their submitted applications.')}</p>
          </div>

          <div className="feature-card">
            <h3>{t('Application Processing')}</h3>
            <p>{t('Administrators can process requests forwarded by faculty staff and return feedback or documents.')}</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact">
        <p>{t('Application Forwarding and Tracking System')}</p>
        <p>{t('Baku State University Request Portal')}</p>
      </footer>
    </>
  )
}

function App() {
  return (
    <LanguageProvider>
      <LanguageSwitcher />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/student-dashboard" element={<ProtectedRoute roles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/submit-application" element={<ProtectedRoute roles={['STUDENT']}><SubmitApplication /></ProtectedRoute>} />
        <Route path="/application-details/:id" element={<ProtectedRoute><ApplicationDetails /></ProtectedRoute>} />
        <Route path="/student-profile" element={<ProtectedRoute roles={['STUDENT']}><StudentProfile /></ProtectedRoute>} />
        <Route path="/faculty-dashboard" element={<ProtectedRoute roles={['FACULTY_STAFF']}><FacultyDashboard /></ProtectedRoute>} />
        <Route path="/admin-dashboard" element={<ProtectedRoute roles={['ADMINISTRATOR']}><AdministratorDashboard /></ProtectedRoute>} />
        <Route path="/super-admin-dashboard" element={<ProtectedRoute roles={['SUPER_ADMIN']}><SuperAdminDashboard /></ProtectedRoute>} />
      </Routes>
    </LanguageProvider>
  )
}

export default App

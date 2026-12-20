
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
  return (
    <>
      {/* Navigation */}
      <nav className="navbar">
        <div className="logo">S.A.M.S.</div>

        <ul className="nav-links">
          <li><a href="#home">Home</a></li>
          <li><a href="#about">About</a></li>
          <li><a href="#services">Services</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>

        <Link to="/login" className="primary-button">
          Login
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="hero-section" id="home">
        <h1>Application Forwarding and Tracking System</h1>

        <p>
          A centralised platform for submitting, reviewing,
          processing and tracking student applications
          within the university.
        </p>

        <Link to="/login" className="primary-button">
          Access Portal
        </Link>
      </section>

      {/* About Section */}
      <section className="features" id="about">
        <h2>About the System</h2>

        <p>
          The Application Forwarding and Tracking System provides
          an organised process for routing student requests to the
          appropriate faculty first, then to central Administration
          when needed. Students can track progress, receive feedback,
          and download completed documents online.
        </p>
      </section>

      {/* Services Section */}
      <section className="features" id="services">
        <h2>System Services</h2>

        <div className="feature-grid">
          <div className="feature-card">
            <h3>Application Submission</h3>
            <p>
              Students can submit applications and
              upload the required supporting documents.
            </p>
          </div>

          <div className="feature-card">
            <h3>Application Review</h3>
            <p>
              Faculty staff can review applications
              and forward them to the relevant office.
            </p>
          </div>

          <div className="feature-card">
            <h3>Application Tracking</h3>
            <p>
              Students can check the current status
              of their submitted applications.
            </p>
          </div>

          <div className="feature-card">
            <h3>Application Processing</h3>
            <p>
              Administrators can process requests forwarded
              by faculty staff and return feedback or documents.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact">
        <p>Application Forwarding and Tracking System</p>
        <p>Baku State University Request Portal</p>
      </footer>
    </>
  )
}

function App() {
  return (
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
  )
}

export default App


import SuperAdminDashboard from './pages/SuperAdminDashboard'
import AdministratorDashboard from './pages/AdministratorDashboard'
import FacultyDashboard from './pages/FacultyDashboard'
import StudentProfile from './pages/StudentProfile'
import ApplicationDetails from './pages/ApplicationDetails'
import SubmitApplication from './pages/SubmitApplication'
import StudentDashboard from './pages/StudentDashboard'
import Login from './pages/Login'
import { Routes, Route, Link } from 'react-router-dom'
import './App.css'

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
        <h1>Student Application Management System</h1>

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
          The Student Application Management System provides
          an organised process for handling student applications.
          It enables students to submit requests and monitor
          their progress, while authorised university staff
          review and process applications.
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
              Administrators can process applications
              and record decisions.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact">
        <p>Student Application Management System</p>
        <p>University Application Management Portal</p>
      </footer>
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student-dashboard" element={<StudentDashboard />} />
      <Route path="/submit-application" element={<SubmitApplication />} />
      <Route path="/application-details/:id" element={<ApplicationDetails />} />
      <Route path="/student-profile" element={<StudentProfile />} />
      <Route path="/faculty-dashboard" element={<FacultyDashboard />} />
      <Route path="/admin-dashboard" element={<AdministratorDashboard />} />
      <Route path="/super-admin-dashboard" element={<SuperAdminDashboard />} />
    </Routes>
  )
}

export default App

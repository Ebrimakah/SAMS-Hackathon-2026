
import { useNavigate } from 'react-router-dom'
import '../App.css'

function Login() {
  const navigate = useNavigate()

  function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const role = formData.get('role')

    const destinations = {
      student: '/student-dashboard',
      faculty: '/faculty-dashboard',
      admin: '/admin-dashboard',
      superadmin: '/super-admin-dashboard'
    }

    navigate(destinations[role] || '/student-dashboard')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome Back</h1>
        <p>Sign in to access the Student Application Management System.</p>

        <form onSubmit={handleSubmit}>
            <div className="form-group">
  <label htmlFor="role">Account Type</label>
  <select id="role" name="role" required defaultValue="">
    <option value="" disabled>Select your account type</option>
    <option value="student">Student</option>
    <option value="faculty">Faculty Staff</option>
    <option value="admin">Administrator</option>
    <option value="superadmin">Super Administrator</option>
  </select>
</div>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              placeholder="Enter your university email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="primary-button login-button">
            Sign In
          </button>
        </form>

        <a href="/" className="back-home">Back to Home</a>
      </div>
    </div>
  )
}

export default Login

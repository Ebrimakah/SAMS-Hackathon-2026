
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../App.css'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      // Send login details to Spring Boot backend
      const response = await fetch(
        'http://localhost:8081/api/users/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: email.trim(),
            password
          })
        }
      )

      // Read backend response
      const responseText = await response.text()

      let data

      // Handle JSON and plain-text responses
      try {
        data = JSON.parse(responseText)
      } catch {
        data = responseText
      }

      // Check login result
      if (!response.ok) {
        throw new Error(
          typeof data === 'string'
            ? data
            : data.message || 'Invalid email or password.'
        )
      }

      // Get user role
      const role = data.role
        ?.toUpperCase()
        .replace(/[\s-]/g, '_')

      // Dashboard destinations
      const destinations = {
        STUDENT: '/student-dashboard',
        FACULTY: '/faculty-dashboard',
        FACULTY_STAFF: '/faculty-dashboard',
        ADMIN: '/admin-dashboard',
        ADMINISTRATOR: '/admin-dashboard',
        SUPERADMIN: '/super-admin-dashboard',
        SUPER_ADMIN: '/super-admin-dashboard',
        SUPER_ADMINISTRATOR: '/super-admin-dashboard'
      }

      const destination = destinations[role]

      // Validate user role
      if (!destination) {
        throw new Error('Your account has an unrecognised role.')
      }

      // Save logged-in user information
      localStorage.setItem(
        'loggedInUser',
        JSON.stringify(data)
      )

      // Redirect to the correct dashboard
      navigate(destination)

    } catch (err) {
      setError(
        err.message || 'Unable to connect to the server.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <h1>Welcome Back</h1>

        <p>
          Sign in to access the Student Application Management System.
        </p>

        <form onSubmit={handleSubmit}>

          {/* Email Address */}
          <div className="form-group">
            <label htmlFor="email">Email Address</label>

            <input
              type="email"
              id="email"
              placeholder="Enter your university email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">Password</label>

            <input
              type="password"
              id="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {/* Error Message */}
          {error && (
            <p
              role="alert"
              style={{
                color: 'red',
                marginBottom: '15px'
              }}
            >
              {error}
            </p>
          )}

          {/* Login Button */}
          <button
            type="submit"
            className="primary-button login-button"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

        </form>

        <a href="/" className="back-home">
          Back to Home
        </a>

      </div>
    </div>
  )
}

export default Login


import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, normalizeRole } from '../api'
import useLanguage from '../useLanguage'
import '../App.css'

function Login() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      const data = await apiRequest('/api/users/login', {
        method: 'POST',
        body: { email: email.trim(), password },
        auth: false
      })

      const role = normalizeRole(data.role)

      // Dashboard destinations
      const destinations = {
        STUDENT: '/student-dashboard',
        FACULTY_STAFF: '/faculty-dashboard',
        ADMINISTRATOR: '/admin-dashboard',
        SUPER_ADMIN: '/super-admin-dashboard',
      }

      const destination = destinations[role]

      // Validate user role
      if (!destination) {
        throw new Error(t('Your account has an unrecognised role.'))
      }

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

        <h1>{t('Welcome Back')}</h1>

        <p>
          {t('Sign in to access the Application Forwarding and Tracking System.')}
        </p>

        <form onSubmit={handleSubmit}>

          {/* Email Address */}
          <div className="form-group">
            <label htmlFor="email">{t('Email Address')}</label>

            <input
              type="email"
              id="email"
              placeholder={t('Enter your university email')}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">{t('Password')}</label>

            <input
              type="password"
              id="password"
              placeholder={t('Enter your password')}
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
              {t(error)}
            </p>
          )}

          {/* Login Button */}
          <button
            type="submit"
            className="primary-button login-button"
            disabled={loading}
          >
            {loading ? t('Signing In...') : t('Sign In')}
          </button>

        </form>

        <a href="/" className="back-home">
          {t('Back to Home')}
        </a>

      </div>
    </div>
  )
}

export default Login

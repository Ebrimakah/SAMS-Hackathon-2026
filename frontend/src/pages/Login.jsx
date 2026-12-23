
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest, normalizeRole, warmBackend } from '../api'
import { ACCOUNT_TYPES, getDashboardForRole, matchesAccountType } from '../loginRoles'
import useLanguage from '../useLanguage'
import '../App.css'

function Login() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [accountType, setAccountType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [backendReady, setBackendReady] = useState(false)

  useEffect(() => {
    let active = true

    warmBackend()
      .then(() => {
        if (active) setBackendReady(true)
      })
      .catch(err => {
        if (active) setError(err.message || t('Unable to connect to the server.'))
      })

    return () => {
      active = false
    }
  }, [t])

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      await warmBackend()
      setBackendReady(true)

      const data = await apiRequest('/api/users/login', {
        method: 'POST',
        body: { email: email.trim(), password },
        auth: false
      })

      const role = normalizeRole(data.role)
      const destination = getDashboardForRole(role)

      // Validate user role
      if (!destination) {
        throw new Error(t('Your account has an unrecognised role.'))
      }

      if (!matchesAccountType(role, accountType)) {
        setError(t('The selected account type does not match your account.'))
        return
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

        {!backendReady && !error && (
          <p role="status">{t('Connecting to the server...')}</p>
        )}

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label htmlFor="accountType">{t('Account Type')}</label>
            <select
              id="accountType"
              name="accountType"
              value={accountType}
              onChange={(event) => setAccountType(event.target.value)}
              required
            >
              <option value="" disabled>{t('Select account type')}</option>
              {ACCOUNT_TYPES.map(({ role, label }) => (
                <option key={role} value={role}>{t(label)}</option>
              ))}
            </select>
          </div>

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

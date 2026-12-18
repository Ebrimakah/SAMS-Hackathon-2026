
import '../App.css'

function Login() {
  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome Back</h1>
        <p>Sign in to access the Student Application Management System.</p>

        <form>
            <div className="form-group">
  <label htmlFor="role">Account Type</label>
  <select id="role" required defaultValue="">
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

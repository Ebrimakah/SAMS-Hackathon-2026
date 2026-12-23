const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://sams-hackathon-api.onrender.com'
    : 'http://localhost:8081')
)
  .replace(/\/$/, '')

let backendReadyPromise

export function warmBackend() {
  if (!backendReadyPromise) {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 90000)

    backendReadyPromise = fetch(`${API_BASE_URL}/api/health`, {
      cache: 'no-store',
      signal: controller.signal
    })
      .then(async response => {
        if (!response.ok) {
          throw new Error('Unable to connect to the server.')
        }
        await response.text()
      })
      .catch(error => {
        backendReadyPromise = undefined
        if (error.name === 'AbortError') {
          throw new Error('The server is taking too long to respond. Please try again.')
        }
        throw error
      })
      .finally(() => window.clearTimeout(timeoutId))
  }

  return backendReadyPromise
}

export function getLoggedInUser() {
  const rawUser = localStorage.getItem('loggedInUser')
  return rawUser ? JSON.parse(rawUser) : null
}

export function normalizeRole(role) {
  const normalized = role?.toUpperCase().replace(/[\s-]/g, '_')
  const aliases = {
    FACULTY: 'FACULTY_STAFF',
    ADMIN: 'ADMINISTRATOR',
    SUPERADMIN: 'SUPER_ADMIN',
    SUPER_ADMINISTRATOR: 'SUPER_ADMIN'
  }
  return aliases[normalized] || normalized
}

export async function apiRequest(path, options = {}) {
  const { auth = true, ...fetchOptions } = options
  const headers = new Headers(fetchOptions.headers || {})
  const user = auth ? getLoggedInUser() : null
  if (user?.accessToken) {
    headers.set('Authorization', `Bearer ${user.accessToken}`)
  }

  let body = fetchOptions.body
  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
    body
  })

  if (response.status === 401 && user?.accessToken) {
    localStorage.removeItem('loggedInUser')
    window.location.assign('/login')
  }

  if (response.status === 204) return null

  const responseText = await response.text()
  let data
  try {
    data = responseText ? JSON.parse(responseText) : null
  } catch {
    data = responseText
  }

  if (!response.ok) {
    const message = response.status === 401 && path === '/api/users/login'
      ? 'Invalid email or password, or the account is inactive.'
      : typeof data === 'string'
        ? data
        : data?.detail || data?.message || 'The request could not be completed.'
    throw new Error(message)
  }

  return data
}

export async function downloadDocument(path, fallbackName) {
  const user = getLoggedInUser()
  const headers = new Headers()
  if (user?.accessToken) {
    headers.set('Authorization', `Bearer ${user.accessToken}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { headers })
  if (response.status === 401 && user?.accessToken) {
    localStorage.removeItem('loggedInUser')
    window.location.assign('/login')
    throw new Error('Your session has expired. Please sign in again.')
  }
  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Unable to download this document.')
  }

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fallbackName || 'application-document'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

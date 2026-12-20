import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiRequest, downloadDocument, getLoggedInUser, normalizeRole } from '../api'
import '../App.css'

function ApplicationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const loggedInUser = getLoggedInUser()
  const role = normalizeRole(loggedInUser?.role)

  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [forwardingReason, setForwardingReason] = useState('')
  const [additionalInformation, setAdditionalInformation] = useState('')
  const [document, setDocument] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function fetchApplication() {
      try {
        setApplication(await apiRequest(`/api/applications/${id}`))
      } catch (requestError) {
        setError(requestError.message || 'Unable to retrieve application details.')
      } finally {
        setLoading(false)
      }
    }

    fetchApplication()
  }, [id])

  const isFacultyStaff = role === 'FACULTY_STAFF'
  const isAdministrator = role === 'ADMINISTRATOR'
  const canProcess = application && (
    (isFacultyStaff && !application.forwardedToAdministration) ||
    (isAdministrator && application.forwardedToAdministration)
  )

  async function updateStatus(status) {
    setSaving(true)
    setActionError('')

    try {
      const updated = await apiRequest(`/api/applications/${id}/status`, {
        method: 'PATCH',
        body: { status, feedback, forwardingReason }
      })
      setApplication(updated)
      setFeedback('')
      setForwardingReason('')
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to update this request.')
    } finally {
      setSaving(false)
    }
  }

  async function sendAdditionalInformation(event) {
    event.preventDefault()
    setSaving(true)
    setActionError('')

    try {
      const updated = await apiRequest(
        `/api/applications/${id}/additional-information`,
        {
          method: 'POST',
          body: { information: additionalInformation }
        }
      )
      setApplication(updated)
      setAdditionalInformation('')
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to send the information.')
    } finally {
      setSaving(false)
    }
  }

  async function uploadCompletedDocument(event) {
    event.preventDefault()
    if (!document) return

    const form = event.currentTarget
    const formData = new FormData()
    formData.append('file', document)
    setSaving(true)
    setActionError('')

    try {
      const updated = await apiRequest(
        `/api/applications/${id}/completed-document`,
        { method: 'PUT', body: formData }
      )
      setApplication(updated)
      setDocument(null)
      form.reset()
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to upload the document.')
    } finally {
      setSaving(false)
    }
  }

  async function download(kind, filename) {
    setActionError('')
    try {
      await downloadDocument(
        `/api/applications/${id}/documents/${kind}`,
        filename
      )
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to download the document.')
    }
  }

  function handleLogout() {
    localStorage.removeItem('loggedInUser')
    navigate('/login')
  }

  function formatDate(date) {
    if (!date) return 'Not available'
    const formattedDate = new Date(date)
    return Number.isNaN(formattedDate.getTime())
      ? date
      : formattedDate.toLocaleString()
  }

  const studentLinks = (
    <>
      <Link to="/student-dashboard">Dashboard</Link>
      <Link to="/submit-application">Submit Application</Link>
      <Link to="/student-dashboard#applications" className="active">My Applications</Link>
      <Link to="/student-profile">My Profile</Link>
    </>
  )
  const staffLinks = role === 'FACULTY_STAFF'
    ? <Link to="/faculty-dashboard">Faculty Dashboard</Link>
    : role === 'ADMINISTRATOR'
      ? <Link to="/admin-dashboard">Administrator Dashboard</Link>
      : <Link to="/super-admin-dashboard">System Dashboard</Link>

  const canCompleteLocally = isFacultyStaff && canProcess && (
    application?.status === 'Under Review' || application?.status === 'Processing'
  )
  const canRequestInformation = canProcess && [
    'Submitted', 'Under Review', 'Processing', 'Forwarded to Administration'
  ].includes(application?.status)
  const canForward = isFacultyStaff && !application?.forwardedToAdministration &&
    ['Under Review', 'Processing'].includes(application?.status)
  const canStartProcessing = isAdministrator &&
    application?.status === 'Forwarded to Administration'
  const canUploadCompletedDocument = isFacultyStaff
    ? ['Under Review', 'Processing'].includes(application?.status)
    : isAdministrator && application?.forwardedToAdministration &&
      ['Forwarded to Administration', 'Processing'].includes(application?.status)

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>Application Forwarding and Tracking System</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>{role === 'STUDENT' ? studentLinks : staffLinks}</nav>
        <button className="logout-button" onClick={handleLogout}>Logout</button>
        <div className="university-logo-container">
          <div className="sidebar-divider"></div>
          <img
            src="/bsu-logo.png.png"
            alt="Baku State University Logo"
            className="university-logo"
          />
          <p>Baku State University</p>
          <div className="sidebar-divider"></div>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <h1>Application Details</h1>
            <p>Track the request and view staff feedback.</p>
          </div>
        </header>

        {loading && <p>Loading application details...</p>}
        {error && <p role="alert">{error}</p>}

        {!loading && application && (
          <section className="dashboard-section">
            <div className="profile-header">
              <div>
                <h2>{application.subject}</h2>
                <p>{application.applicationNumber || `ID: ${application.id}`}</p>
              </div>
              <span className="student-info">{application.status}</span>
            </div>

            <div className="profile-details">
              <div className="detail-item">
                <label>Application Type</label>
                <p>{application.applicationType}</p>
              </div>
              <div className="detail-item">
                <label>Faculty</label>
                <p>{application.faculty}</p>
              </div>
              <div className="detail-item">
                <label>Student</label>
                <p>{application.studentName}</p>
              </div>
              <div className="detail-item">
                <label>Submitted</label>
                <p>{formatDate(application.submissionDate)}</p>
              </div>
              <div className="detail-item">
                <label>Last Updated</label>
                <p>{formatDate(application.lastUpdated)}</p>
              </div>
            </div>

            <div className="detail-item">
              <label>Request Description</label>
              <p>{application.description}</p>
            </div>

            {role === 'STUDENT' && (
              <p>
                Staff responses and completed documents are available here.
                You do not need to collect documents in person.
              </p>
            )}

            {application.studentAdditionalInformation && (
              <div className="detail-item">
                <label>Additional Information from Student</label>
                <p>{application.studentAdditionalInformation}</p>
              </div>
            )}

            {application.feedback && (
              <div className="detail-item">
                <label>Staff Feedback</label>
                <p>{application.feedback}</p>
              </div>
            )}

            {application.forwardingReason && (
              <div className="detail-item">
                <label>Forwarding Explanation</label>
                <p>{application.forwardingReason}</p>
              </div>
            )}

            {application.supportingDocumentName && (
              <p>
                Supporting document:{' '}
                <button
                  type="button"
                  className="application-link"
                  onClick={() => download('supporting', application.supportingDocumentName)}
                >
                  {application.supportingDocumentName}
                </button>
              </p>
            )}

            {application.completedDocumentName &&
              (role !== 'STUDENT' || application.status === 'Completed') && (
              <p>
                Completed document:{' '}
                <button
                  type="button"
                  className="application-link"
                  onClick={() => download('completed', application.completedDocumentName)}
                >
                  Download {application.completedDocumentName}
                </button>
              </p>
            )}

            {role === 'STUDENT' &&
              application.status === 'Awaiting Student Information' && (
                <form className="application-form" onSubmit={sendAdditionalInformation}>
                  <div className="form-group">
                    <label htmlFor="additionalInformation">
                      Provide the requested information
                    </label>
                    <textarea
                      id="additionalInformation"
                      rows="4"
                      value={additionalInformation}
                      onChange={event => setAdditionalInformation(event.target.value)}
                      required
                      maxLength={2000}
                    />
                  </div>
                  <button className="primary-button" disabled={saving}>
                    Send Information
                  </button>
                </form>
              )}

            {canProcess && (
              <section className="dashboard-section">
                <h2>Process Request</h2>
                <div className="form-group">
                  <label htmlFor="staffFeedback">Feedback to the student</label>
                  <textarea
                    id="staffFeedback"
                    rows="3"
                    value={feedback}
                    onChange={event => setFeedback(event.target.value)}
                    maxLength={4000}
                  />
                </div>

                {canForward && (
                  <div className="form-group">
                    <label htmlFor="forwardingReason">
                      Why does this need central Administration?
                    </label>
                    <textarea
                      id="forwardingReason"
                      rows="3"
                      value={forwardingReason}
                      onChange={event => setForwardingReason(event.target.value)}
                      maxLength={2000}
                    />
                  </div>
                )}

                <div className="profile-actions">
                  {application.status === 'Submitted' && isFacultyStaff && (
                    <button
                      className="primary-button"
                      onClick={() => updateStatus('Under Review')}
                      disabled={saving}
                    >
                      Start Review
                    </button>
                  )}
                  {canStartProcessing && (
                    <button
                      className="primary-button"
                      onClick={() => updateStatus('Processing')}
                      disabled={saving}
                    >
                      Start Processing
                    </button>
                  )}
                  {canRequestInformation && (
                    <button
                      className="secondary-button"
                      onClick={() => updateStatus('Awaiting Student Information')}
                      disabled={saving || !feedback.trim()}
                    >
                      Request Information
                    </button>
                  )}
                  {canForward && (
                    <button
                      className="secondary-button"
                      onClick={() => updateStatus('Forwarded to Administration')}
                      disabled={saving || !forwardingReason.trim()}
                    >
                      Forward to Administration
                    </button>
                  )}
                  {canCompleteLocally && (
                    <button
                      className="primary-button"
                      onClick={() => updateStatus('Completed')}
                      disabled={saving || !feedback.trim()}
                    >
                      Complete Request
                    </button>
                  )}
                  {isAdministrator && application.forwardedToAdministration &&
                    ['Processing', 'Forwarded to Administration'].includes(application.status) && (
                      <button
                        className="primary-button"
                        onClick={() => updateStatus('Completed')}
                        disabled={saving || !feedback.trim()}
                      >
                        Complete Request
                      </button>
                    )}
                </div>

                {canUploadCompletedDocument && (
                  <form className="application-form" onSubmit={uploadCompletedDocument}>
                    <div className="form-group">
                      <label htmlFor="completedDocument">Upload completed document</label>
                      <input
                        id="completedDocument"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={event => setDocument(event.target.files?.[0] || null)}
                      />
                      <small>PDF, DOC, or DOCX; maximum 10 MB.</small>
                    </div>
                    <button
                      className="secondary-button"
                      disabled={saving || !document}
                    >
                      Upload Document
                    </button>
                  </form>
                )}
              </section>
            )}

            {actionError && <p role="alert">{actionError}</p>}
          </section>
        )}
      </main>
    </div>
  )
}

export default ApplicationDetails

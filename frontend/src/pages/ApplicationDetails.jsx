import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiRequest, downloadDocument, getLoggedInUser, normalizeRole } from '../api'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

function ApplicationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const loggedInUser = getLoggedInUser()
  const role = normalizeRole(loggedInUser?.role)

  const [application, setApplication] = useState(null)
  const [responseDocuments, setResponseDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [forwardingReason, setForwardingReason] = useState('')
  const [additionalInformation, setAdditionalInformation] = useState('')
  const [document, setDocument] = useState(null)
  const [responseDocument, setResponseDocument] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function fetchApplication() {
      try {
        const [applicationData, documents] = await Promise.all([
          apiRequest(`/api/applications/${id}`),
          apiRequest(`/api/applications/${id}/documents`)
        ])
        setApplication(applicationData)
        setResponseDocuments(documents)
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

  function getApplicationType(type) {
    const types = {
      leave: 'Leave of Absence',
      transcript: 'Academic Transcript',
      certificate: 'Student Certificate',
      other: 'Other Request'
    }

    return t(types[type?.toLowerCase()] || type || 'Not specified')
  }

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

  async function uploadResponseDocument(event) {
    event.preventDefault()
    if (!responseDocument) return

    const form = event.currentTarget
    const formData = new FormData()
    formData.append('file', responseDocument)
    setSaving(true)
    setActionError('')

    try {
      const saved = await apiRequest(`/api/applications/${id}/documents`, {
        method: 'POST',
        body: formData
      })
      setResponseDocuments(documents => [saved, ...documents])
      setResponseDocument(null)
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

  async function downloadResponseDocument(responseDocument) {
    setActionError('')
    try {
      await downloadDocument(
        `/api/applications/${id}/documents/${responseDocument.id}/download`,
        responseDocument.fileName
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
    if (!date) return t('Not available')
    const formattedDate = new Date(date)
    return Number.isNaN(formattedDate.getTime())
      ? date
      : formattedDate.toLocaleString(language === 'az' ? 'az-AZ' : 'en-US')
  }

  const studentLinks = (
    <>
      <SidebarLink to="/student-dashboard" icon="dashboard">
        {t('Dashboard')}
      </SidebarLink>
      <SidebarLink to="/submit-application" icon="submit">
        {t('Submit Application')}
      </SidebarLink>
      <SidebarLink to="/student-dashboard#applications" icon="applications" className="active">
        {t('My Applications')}
      </SidebarLink>
      <SidebarLink to="/student-profile" icon="profile">
        {t('My Profile')}
      </SidebarLink>
    </>
  )
  const staffLinks = role === 'FACULTY_STAFF'
    ? <SidebarLink to="/faculty-dashboard" icon="dashboard">{t('Faculty Dashboard')}</SidebarLink>
    : role === 'ADMINISTRATOR'
      ? <SidebarLink to="/admin-dashboard" icon="dashboard">{t('Administrator Dashboard')}</SidebarLink>
      : <SidebarLink to="/super-admin-dashboard" icon="dashboard">{t('System Dashboard')}</SidebarLink>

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
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>
        <div className="sidebar-divider"></div>
        <nav>{role === 'STUDENT' ? studentLinks : staffLinks}</nav>
        <SidebarLogoutButton onClick={handleLogout}>{t('Logout')}</SidebarLogoutButton>
        <div className="university-logo-container">
          <div className="sidebar-divider"></div>
          <img
            src="/bsu-logo.png.png"
            alt={t('Baku State University')}
            className="university-logo"
          />
          <p>{t('Baku State University')}</p>
          <div className="sidebar-divider"></div>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <h1>{t('Application Details')}</h1>
            <p>{t('Track the request and view staff feedback.')}</p>
          </div>
        </header>

        {loading && <p>{t('Loading application details...')}</p>}
        {error && <p role="alert">{t(error)}</p>}

        {!loading && application && (
          <section className="dashboard-section">
            <div className="profile-header">
              <div>
                <h2>{application.subject}</h2>
                <p>{application.applicationNumber || t('ID: {id}', { id: application.id })}</p>
              </div>
              <span className="student-info">{t(application.status)}</span>
            </div>

            <div className="profile-details">
              <div className="detail-item">
                <label>{t('Application Type')}</label>
                <p>{getApplicationType(application.applicationType)}</p>
              </div>
              <div className="detail-item">
                <label>{t('Faculty')}</label>
                <p>{application.faculty}</p>
              </div>
              <div className="detail-item">
                <label>{t('Student')}</label>
                <p>{application.studentName}</p>
              </div>
              <div className="detail-item">
                <label>{t('Submitted')}</label>
                <p>{formatDate(application.submissionDate)}</p>
              </div>
              <div className="detail-item">
                <label>{t('Last Updated')}</label>
                <p>{formatDate(application.lastUpdated)}</p>
              </div>
            </div>

            <div className="detail-item">
              <label>{t('Request Description')}</label>
              <p>{application.description}</p>
            </div>

            {role === 'STUDENT' && (
              <p>
                {t('Staff responses and completed documents are available here. You do not need to collect documents in person.')}
              </p>
            )}

            {application.studentAdditionalInformation && (
              <div className="detail-item">
                <label>{t('Additional Information from Student')}</label>
                <p>{application.studentAdditionalInformation}</p>
              </div>
            )}

            {application.feedback && (
              <div className="detail-item">
                <label>{t('Staff Feedback')}</label>
                <p>{application.feedback}</p>
              </div>
            )}

            {application.forwardingReason && (
              <div className="detail-item">
                <label>{t('Forwarding Explanation')}</label>
                <p>{application.forwardingReason}</p>
              </div>
            )}

            {application.supportingDocumentName && (
              <p>
                {t('Supporting document:')}{' '}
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
                {t('Completed document:')}{' '}
                <button
                  type="button"
                  className="application-link"
                  onClick={() => download('completed', application.completedDocumentName)}
                >
                  {t('Download {filename}', { filename: application.completedDocumentName })}
                </button>
              </p>
            )}

            <section className="dashboard-section">
              <h2>{t('Documents from staff')}</h2>
              {responseDocuments.length > 0 ? (
                <ul>
                  {responseDocuments.map(responseDocument => (
                    <li key={responseDocument.id}>
                      <button
                        type="button"
                        className="application-link"
                        onClick={() => downloadResponseDocument(responseDocument)}
                      >
                        {t('Download {filename}', { filename: responseDocument.fileName })}
                      </button>
                      <span>
                        {' '}{t('Uploaded by {name} on {date}', {
                          name: responseDocument.uploadedBy,
                          date: formatDate(responseDocument.uploadedAt)
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{t('No additional documents have been uploaded.')}</p>
              )}
            </section>

            {role === 'STUDENT' &&
              application.status === 'Awaiting Student Information' && (
                <form className="application-form" onSubmit={sendAdditionalInformation}>
                  <div className="form-group">
                    <label htmlFor="additionalInformation">
                      {t('Provide the requested information')}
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
                    {t('Send Information')}
                  </button>
                </form>
              )}

            {canProcess && (
              <section className="dashboard-section">
                <h2>{t('Process Request')}</h2>
                <div className="form-group">
                  <label htmlFor="staffFeedback">{t('Feedback to the student')}</label>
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
                      {t('Why does this need central Administration?')}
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
                      {t('Start Review')}
                    </button>
                  )}
                  {canStartProcessing && (
                    <button
                      className="primary-button"
                      onClick={() => updateStatus('Processing')}
                      disabled={saving}
                    >
                      {t('Start Processing')}
                    </button>
                  )}
                  {canRequestInformation && (
                    <button
                      className="secondary-button"
                      onClick={() => updateStatus('Awaiting Student Information')}
                      disabled={saving || !feedback.trim()}
                    >
                      {t('Request Information')}
                    </button>
                  )}
                  {canForward && (
                    <button
                      className="secondary-button"
                      onClick={() => updateStatus('Forwarded to Administration')}
                      disabled={saving || !forwardingReason.trim()}
                    >
                      {t('Forward to Administration')}
                    </button>
                  )}
                  {canCompleteLocally && (
                    <button
                      className="primary-button"
                      onClick={() => updateStatus('Completed')}
                      disabled={saving || !feedback.trim()}
                    >
                      {t('Complete Request')}
                    </button>
                  )}
                  {isAdministrator && application.forwardedToAdministration &&
                    ['Processing', 'Forwarded to Administration'].includes(application.status) && (
                      <button
                        className="primary-button"
                        onClick={() => updateStatus('Completed')}
                        disabled={saving || !feedback.trim()}
                      >
                        {t('Complete Request')}
                      </button>
                    )}
                </div>

                {canUploadCompletedDocument && (
                  <>
                    <form className="application-form" onSubmit={uploadResponseDocument}>
                      <div className="form-group">
                        <label htmlFor="responseDocument">
                          {t('Upload a document for the student')}
                        </label>
                        <input
                          id="responseDocument"
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={event => setResponseDocument(event.target.files?.[0] || null)}
                        />
                        <small>{t('PDF, DOC, or DOCX; maximum 10 MB.')}</small>
                      </div>
                      <button
                        className="secondary-button"
                        disabled={saving || !responseDocument}
                      >
                        {t('Upload Student Document')}
                      </button>
                    </form>

                  <form className="application-form" onSubmit={uploadCompletedDocument}>
                    <div className="form-group">
                      <label htmlFor="completedDocument">{t('Upload completed document')}</label>
                      <input
                        id="completedDocument"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={event => setDocument(event.target.files?.[0] || null)}
                      />
                      <small>{t('PDF, DOC, or DOCX; maximum 10 MB.')}</small>
                    </div>
                    <button
                      className="secondary-button"
                      disabled={saving || !document}
                    >
                      {t('Upload Document')}
                    </button>
                  </form>
                  </>
                )}
              </section>
            )}

            {actionError && <p role="alert">{t(actionError)}</p>}
          </section>
        )}
      </main>
    </div>
  )
}

export default ApplicationDetails

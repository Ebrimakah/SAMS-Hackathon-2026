import { useEffect, useRef, useState } from 'react'
import useLanguage from '../useLanguage'
import { getAnswerKey } from './faqKnowledge'

const suggestedQuestions = [
  'How do I submit an application?',
  'How do I track my application?',
  'Which documents can I upload?',
  'How does the process work from the landing page to login?',
  'How does faculty routing work?',
  'What does “Under Review” mean?',
  'Can I edit or cancel my request?'
]

const answerTextKeys = {
  mazunGreeting: 'Hi! I’m Mazun, your S.A.M.S. student helper. Ask me a question in your own words about applications, statuses, documents, or signing in.',
  answerGreeting: 'Hello! I can help with submitting and tracking S.A.M.S. requests, documents, and account access. What would you like to know?',
  answerThanks: 'You’re welcome! Ask me another question if you need help with your S.A.M.S. request.',
  answerSubmit: 'Sign in with your student account and open “Submit Application.” Choose a request type and faculty, then enter a subject and description. A supporting document is optional; if you add one, it must be PDF, DOC, or DOCX and no larger than 10 MB.',
  answerRequestTypes: 'The form offers Leave of Absence, Academic Transcript, Student Certificate, and Other Request. Choose the closest match; for anything else, select Other Request and explain what you need in the subject and description.',
  answerTrack: 'Open “My Applications” on your student dashboard and select a request to view its status and staff feedback. I can’t access your personal account or look up a request for you, so use the dashboard for the latest information.',
  answerStatuses: 'Submitted means the request was received. Under Review means staff are reviewing it; Processing means they are working on it. Awaiting Student Information means you need to reply. Forwarded to Administration means it was sent for central processing. Completed means processing is finished; download a completed document from the details page if staff provided one.',
  answerWorkflow: 'Start on the landing page and choose Login or Access Portal. The frontend sends your email and password to the backend login endpoint (/api/users/login). If they are valid, the backend returns your role and access token, and the frontend opens the matching dashboard. As a student, submit a request from Submit Application; the frontend sends it to /api/applications, and the backend validates and stores it with status Submitted. Faculty staff review requests for their faculty and may process them or forward them to Administration. Administrators handle forwarded requests; Super Admin manages accounts and monitors the system. For local use, the backend must be running at the API address configured for the frontend (default: http://localhost:8081).',
  answerDocuments: 'Supporting documents are optional when you first submit. The system accepts PDF, DOC, or DOCX files up to 10 MB. If an upload fails, check the file type and size.',
  answerRouting: 'Your request goes first to the faculty you select. Faculty staff can process it or forward it to central Administration with an explanation. Administration handles requests forwarded by faculty.',
  answerAdditionalInformation: 'When a request is “Awaiting Student Information,” open it from “My Applications,” enter the requested details in “Provide the requested information,” and send them. The request returns to its previous workflow stage.',
  answerCompletedDocument: 'Open the completed request from “My Applications.” If staff uploaded a completed document, you can download it from the application details page.',
  answerLogin: 'Sign in with the email address and password for your student account. If you do not have an account, cannot access it, or it is inactive, contact your system administrator.',
  answerPassword: 'Mazun can’t reset passwords. Contact your system administrator for help recovering or changing your account password, and never share your password in a chat or application description.',
  answerEditCancel: 'S.A.M.S. does not provide a student option to edit or cancel a submitted request. Contact the faculty handling it and explain what needs to change. Avoid submitting a duplicate unless staff advise you to.',
  answerWaitingTime: 'S.A.M.S. does not show a guaranteed processing time. Check the request status and staff feedback under “My Applications.” If you need an update, contact the faculty handling your request and include its application number.',
  answerTroubleshooting: 'Try checking your connection and refreshing the page, then sign in again if needed. If the problem continues, contact your system administrator or the office handling the request. Share the error message or application number, but never your password.',
  answerFallback: 'I can answer questions about submitting or tracking requests, request types, statuses, documents, faculty routing, additional information, and account access. I can’t access private student records or answer unrelated questions—try rephrasing your S.A.M.S. question.'
}

function FAQAssistant() {
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [isResponding, setIsResponding] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', key: 'mazunGreeting' }
  ])
  const messagesRef = useRef(null)
  const responseTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(responseTimer.current), [])

  useEffect(() => {
    const messageList = messagesRef.current
    if (messageList) {
      messageList.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, isResponding])

  function askQuestion(text) {
    const trimmedQuestion = text.trim()
    if (!trimmedQuestion || isResponding) return

    setMessages(previous => [...previous, { role: 'user', text: trimmedQuestion }])
    setQuestion('')
    setIsResponding(true)
    responseTimer.current = window.setTimeout(() => {
      setMessages(previous => [...previous, {
        role: 'assistant',
        key: getAnswerKey(trimmedQuestion)
      }])
      setIsResponding(false)
      responseTimer.current = null
    }, 450)
  }

  function handleSubmit(event) {
    event.preventDefault()
    askQuestion(question)
  }

  return (
    <div className={`faq-assistant${isOpen ? ' is-open' : ''}${isResponding || messages.length > 1 ? ' is-expanded' : ''}`}>
      {isOpen && (
        <section
          className={`faq-assistant-panel${isResponding || messages.length > 1 ? ' is-expanded' : ''}`}
          role="dialog"
          aria-label={t('Ask Mazun')}
        >
          <header className="faq-assistant-header">
            <div className="faq-assistant-avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.3A2.5 2.5 0 0 1 4 13.5z" />
                <path d="M8 8h8M8 11.5h5" />
              </svg>
            </div>
            <div>
              <h2>{t('Ask Mazun')}</h2>
              <p>{t('Your S.A.M.S. student assistant')}</p>
            </div>
            <button
              className="faq-assistant-close"
              type="button"
              aria-label={t('Close Mazun assistant')}
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="faq-assistant-messages" aria-live="polite" ref={messagesRef}>
            {messages.map((message, index) => (
              <div
                className={`faq-assistant-message ${message.role}`}
                key={`${message.role}-${index}`}
              >
                {message.role === 'assistant'
                  ? t(answerTextKeys[message.key])
                  : message.text}
              </div>
            ))}
            {isResponding && (
              <div className="faq-assistant-message assistant">
                {t('Mazun is typing...')}
              </div>
            )}
          </div>

          {messages.length === 1 && (
            <div className="faq-assistant-suggestions">
              <p>{t('Frequently asked questions')}</p>
              {suggestedQuestions.map(questionKey => (
                <button
                  type="button"
                  key={questionKey}
                  disabled={isResponding}
                  onClick={() => askQuestion(t(questionKey))}
                >
                  {t(questionKey)}
                </button>
              ))}
            </div>
          )}

          <form className="faq-assistant-form" onSubmit={handleSubmit}>
            <input
              type="search"
              aria-label={t('Ask Mazun')}
              placeholder={t('Ask about your S.A.M.S. question')}
              value={question}
              onChange={event => setQuestion(event.target.value)}
              disabled={isResponding}
            />
            <button type="submit" disabled={!question.trim() || isResponding}>
              {t('Send')}
            </button>
          </form>
        </section>
      )}

      <button
        className="faq-assistant-toggle"
        type="button"
        aria-label={t(isOpen ? 'Close Mazun assistant' : 'Open Mazun assistant')}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(open => !open)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.3A2.5 2.5 0 0 1 4 13.5z" />
          <path d="M8 8h8M8 11.5h5" />
        </svg>
        <span>Mazun</span>
      </button>
    </div>
  )
}

export default FAQAssistant

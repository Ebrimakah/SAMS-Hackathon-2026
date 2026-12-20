import { useEffect, useRef, useState } from 'react'
import useLanguage from '../useLanguage'

const suggestedQuestions = [
  ['How do I submit an application?', 'answerSubmit'],
  ['How do I track my application?', 'answerTrack'],
  ['Which documents can I upload?', 'answerDocuments'],
  ['How does faculty routing work?', 'answerRouting']
]

const answerTextKeys = {
  mazunGreeting: 'Hi! I’m Mazun, your S.A.M.S. helper. Ask me about submitting or tracking an application.',
  answerSubmit: 'To submit a request, sign in with a student account, choose “Submit Application,” select your request type and faculty, and complete the subject and description.',
  answerTrack: 'Open “My Applications” on your student dashboard, then select an application to view its current status and staff updates.',
  answerDocuments: 'Supporting documents may be PDF, DOC, or DOCX files up to 10 MB.',
  answerRouting: 'Your request first goes to the faculty you select. Faculty staff may process it there or forward it to central Administration.',
  answerAdditionalInformation: 'Open the application details and fill in the “Provide the requested information” box, then send it.',
  answerCompletedDocument: 'Completed documents are available from the application details page when the request is marked Completed.',
  answerLogin: 'Sign in using the email and password for your account. If you don’t have an account or can’t sign in, contact your system administrator.',
  answerFallback: 'I can help with application submission, tracking, document uploads, faculty routing, and account access. Try one of those questions.'
}

function normalizeQuestion(question) {
  return question.toLocaleLowerCase().replace(/[əışçğöü]/g, character => ({
    ə: 'e',
    ı: 'i',
    ş: 's',
    ç: 'c',
    ğ: 'g',
    ö: 'o',
    ü: 'u'
  })[character])
}

function getAnswerKey(question) {
  const normalized = normalizeQuestion(question)
  const includesAny = (...terms) => terms.some(term => normalized.includes(term))

  if (includesAny('completed document', 'finished document', 'tamamlanmis sened')) {
    return 'answerCompletedDocument'
  }
  if (includesAny('track', 'tracking', 'status', 'where is', 'izle', 'gedisat')) {
    return 'answerTrack'
  }
  if (includesAny('additional information', 'more information', 'elave melumat', 'information requested')) {
    return 'answerAdditionalInformation'
  }
  if (includesAny('faculty', 'fakulte', 'route', 'routing', 'yonlendir')) {
    return 'answerRouting'
  }
  if (includesAny('document', 'upload', 'file', 'pdf', 'doc', 'sened')) {
    return 'answerDocuments'
  }
  if (includesAny('login', 'sign in', 'password', 'account', 'hesab', 'sifre')) {
    return 'answerLogin'
  }
  if (includesAny('submit', 'apply', 'send', 'application', 'request', 'muraciet', 'gonder')) {
    return 'answerSubmit'
  }
  return 'answerFallback'
}

function FAQAssistant() {
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [isResponding, setIsResponding] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', key: 'mazunGreeting' }
  ])
  const responseTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(responseTimer.current), [])

  function askQuestion(text, answerKey) {
    const trimmedQuestion = text.trim()
    if (!trimmedQuestion || isResponding) return

    setMessages(previous => [...previous, { role: 'user', text: trimmedQuestion }])
    setQuestion('')
    setIsResponding(true)
    responseTimer.current = window.setTimeout(() => {
      setMessages(previous => [...previous, {
        role: 'assistant',
        key: answerKey || getAnswerKey(trimmedQuestion)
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
              <p>{t('Your S.A.M.S. FAQ assistant')}</p>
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

          <div className="faq-assistant-messages" aria-live="polite">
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
              {suggestedQuestions.map(([questionKey, answerKey]) => (
                <button
                  type="button"
                  key={questionKey}
                  disabled={isResponding}
                  onClick={() => askQuestion(t(questionKey), answerKey)}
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
              placeholder="ask mazun"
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

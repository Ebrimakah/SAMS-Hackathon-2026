const answerIntents = [
  {
    key: 'answerPassword',
    phrases: ['forgot my password', 'reset my password', 'change my password', 'password reset'],
    keywords: ['password', 'forgot', 'reset', 'sifre', 'parol']
  },
  {
    key: 'answerAdditionalInformation',
    phrases: [
      'awaiting student information',
      'provide more information',
      'send more information',
      'request more information',
      'additional information',
      'information was requested',
      'elave melumat',
      'melumat gonder'
    ],
    keywords: ['awaiting', 'additional', 'information', 'elave', 'melumat']
  },
  {
    key: 'answerCompletedDocument',
    phrases: [
      'completed document',
      'finished document',
      'download my document',
      'get my completed',
      'tamamlanmis sened',
      'hazir sened'
    ],
    keywords: ['completed', 'finished', 'download', 'hazir', 'sened']
  },
  {
    key: 'answerEditCancel',
    phrases: [
      'edit my application',
      'change my application',
      'cancel my application',
      'delete my application',
      'withdraw my request',
      'edit or cancel'
    ],
    keywords: ['edit', 'change', 'cancel', 'delete', 'withdraw', 'duplicate']
  },
  {
    key: 'answerWaitingTime',
    phrases: ['how long does it take', 'how long will it take', 'processing time'],
    keywords: ['delay', 'waiting', 'wait', 'long', 'week', 'month']
  },
  {
    key: 'answerTroubleshooting',
    phrases: ['something went wrong', 'not working', 'unable to submit', 'cannot submit'],
    keywords: ['error', 'failed', 'failure', 'problem', 'issue', 'broken']
  },
  {
    key: 'answerTrack',
    phrases: [
      'where is my application',
      'where is my request',
      'track my application',
      'check my application',
      'application status',
      'request status',
      'muracietim harada',
      'muracietimi izle'
    ],
    keywords: ['track', 'tracking', 'status', 'progress', 'pending', 'update', 'where', 'harada', 'gedisat', 'izle']
  },
  {
    key: 'answerDocuments',
    phrases: [
      'which documents can i upload',
      'what documents can i upload',
      'supporting document',
      'file size',
      'file format',
      'document format',
      'upload a file'
    ],
    keywords: ['document', 'upload', 'file', 'pdf', 'doc', 'docx', 'sened', 'fayl']
  },
  {
    key: 'answerRouting',
    phrases: [
      'how does faculty routing work',
      'which faculty should i select',
      'send to administration',
      'forward to administration',
      'who receives my request',
      'muraciet hara gonderilir'
    ],
    keywords: ['faculty', 'fakulte', 'route', 'routing', 'forward', 'administration', 'admin', 'yonlendir']
  },
  {
    key: 'answerWorkflow',
    phrases: [
      'how does the system work',
      'how does the process work',
      'from the landing page',
      'frontend to backend',
      'from login to submission',
      'what happens after login',
      'end to end process',
      'muraciet prosesi nece isleyir'
    ],
    keywords: ['frontend', 'backend', 'api', 'workflow', 'process', 'landing', 'begin']
  },
  {
    key: 'answerRequestTypes',
    phrases: ['application type', 'what can i request', 'request a transcript', 'request a certificate'],
    keywords: ['transcript', 'certificate', 'leave', 'type', 'novu']
  },
  {
    key: 'answerSubmit',
    phrases: [
      'how do i submit',
      'how can i submit',
      'submit an application',
      'create an application',
      'start an application',
      'send a request',
      'muraciet gonder'
    ],
    keywords: ['submit', 'apply', 'application', 'request', 'send', 'muraciet', 'gonder']
  },
  {
    key: 'answerLogin',
    phrases: ['sign in', 'log in', 'cannot access my account', 'do not have an account'],
    keywords: ['login', 'signin', 'account', 'access', 'email', 'hesab', 'daxil']
  }
]

const greetingWords = new Set(['hi', 'hello', 'hey', 'salam'])
const thanksWords = new Set(['thanks', 'thank', 'tesekkur'])
const statusNames = [
  'submitted',
  'under review',
  'processing',
  'awaiting student information',
  'forwarded to administration',
  'completed'
]

function normalizeQuestion(question) {
  return question
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ə]/g, 'e')
    .replace(/[ı]/g, 'i')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function containsPhrase(question, phrase) {
  const questionTokens = question.split(' ')
  const phraseTokens = phrase.split(' ')

  return questionTokens.some((_, start) => (
    phraseTokens.every((token, offset) => {
      const questionToken = questionTokens[start + offset]
      return questionToken === token || questionToken?.startsWith(token)
    })
  ))
}

function scoreIntent(question, tokens, intent) {
  const phraseScore = intent.phrases.reduce((highest, phrase) => (
    containsPhrase(question, phrase)
      ? Math.max(highest, phrase.split(' ').length + 2)
      : highest
  ), 0)
  const keywordScore = intent.keywords.reduce((score, keyword) => (
    tokens.some(token => token === keyword || token.startsWith(keyword))
      ? score + 1
      : score
  ), 0)

  return phraseScore + keywordScore
}

export function getAnswerKey(question) {
  const normalized = normalizeQuestion(question)
  const tokens = normalized.split(' ')

  if (tokens.length <= 2 && tokens.some(token => greetingWords.has(token))) {
    return 'answerGreeting'
  }
  if (tokens.length <= 4 && tokens.some(token => thanksWords.has(token))) {
    return 'answerThanks'
  }
  if (
    statusNames.some(status => containsPhrase(normalized, status)) &&
    tokens.some(token => ['mean', 'means', 'meaning', 'explain', 'demek', 'nedir'].includes(token))
  ) {
    return 'answerStatuses'
  }

  let bestIntent
  let bestScore = 0

  for (const intent of answerIntents) {
    const score = scoreIntent(normalized, tokens, intent)
    if (score > bestScore) {
      bestIntent = intent
      bestScore = score
    }
  }

  return bestIntent?.key || 'answerFallback'
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { getAnswerKey } from './faqKnowledge.js'

test('matches natural questions about submitting, tracking, and request types', () => {
  assert.equal(getAnswerKey('I need to get an academic transcript. What should I do?'), 'answerRequestTypes')
  assert.equal(getAnswerKey('Where is my application? It has been pending for a week.'), 'answerTrack')
  assert.equal(getAnswerKey('How can I send a new request?'), 'answerSubmit')
  assert.equal(getAnswerKey('How does the process work from the landing page to login?'), 'answerWorkflow')
})

test('prioritizes the right help for status explanations and requested information', () => {
  assert.equal(getAnswerKey('What does Under Review mean?'), 'answerStatuses')
  assert.equal(getAnswerKey('My request says Awaiting Student Information. What now?'), 'answerAdditionalInformation')
  assert.equal(getAnswerKey('How do I download my completed document?'), 'answerCompletedDocument')
})

test('handles upload, routing, account, and Azerbaijani questions', () => {
  assert.equal(getAnswerKey('Can I upload a 15 MB PDF?'), 'answerDocuments')
  assert.equal(getAnswerKey('Who receives my request first, faculty or administration?'), 'answerRouting')
  assert.equal(getAnswerKey('I forgot my password'), 'answerPassword')
  assert.equal(getAnswerKey('Müraciətim haradadır?'), 'answerTrack')
})

test('uses safe, useful answers for unsupported questions', () => {
  assert.equal(getAnswerKey('What is the weather tomorrow?'), 'answerFallback')
  assert.equal(getAnswerKey('Can I cancel my request?'), 'answerEditCancel')
})

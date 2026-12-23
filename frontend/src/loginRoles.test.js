import assert from 'node:assert/strict'
import test from 'node:test'
import { ACCOUNT_TYPES, getDashboardForRole, matchesAccountType } from './loginRoles.js'

test('provides a dashboard destination for each supported account type', () => {
  assert.deepEqual(
    ACCOUNT_TYPES.map(({ role }) => getDashboardForRole(role)),
    [
      '/student-dashboard',
      '/faculty-dashboard',
      '/admin-dashboard',
      '/super-admin-dashboard'
    ]
  )
})

test('requires the selected account type to match the authenticated role', () => {
  assert.equal(matchesAccountType('FACULTY_STAFF', 'FACULTY_STAFF'), true)
  assert.equal(matchesAccountType('FACULTY_STAFF', 'STUDENT'), false)
  assert.equal(matchesAccountType('UNKNOWN', 'STUDENT'), false)
})

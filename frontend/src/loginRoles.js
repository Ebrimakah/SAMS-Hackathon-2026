export const ACCOUNT_TYPES = [
  { role: 'STUDENT', destination: '/student-dashboard', label: 'Student' },
  { role: 'FACULTY_STAFF', destination: '/faculty-dashboard', label: 'Faculty Staff' },
  { role: 'ADMINISTRATOR', destination: '/admin-dashboard', label: 'Administrator' },
  { role: 'SUPER_ADMIN', destination: '/super-admin-dashboard', label: 'Super Administrator' }
]

export function getDashboardForRole(role) {
  return ACCOUNT_TYPES.find(accountType => accountType.role === role)?.destination
}

export function matchesAccountType(actualRole, selectedRole) {
  return actualRole === selectedRole
}

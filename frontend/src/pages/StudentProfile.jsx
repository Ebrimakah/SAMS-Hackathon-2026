
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useLanguage from '../useLanguage'
import SidebarLink from '../components/SidebarLink'
import SidebarLogoutButton from '../components/SidebarLogoutButton'
import '../App.css'

const defaultStudent = {
  fullName: 'Student Name',
  studentId: 'BSU-2026-001',
  email: 'student@example.com',
  faculty: 'Faculty of Applied Mathematics and Cybernetics',
  department: 'Computer Science',
  programme: 'Bachelor of Science in Computer Science',
  accountType: 'Student'
}

function StudentProfile() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  // Load saved profile or use default information
  const [student, setStudent] = useState(() => {
    const savedProfile = JSON.parse(
      localStorage.getItem('studentProfile') || 'null'
    )

    if (!savedProfile) return defaultStudent

    return {
      fullName: savedProfile.fullName || savedProfile.FullName || defaultStudent.fullName,
      studentId: savedProfile.studentId || savedProfile.StudentId || defaultStudent.studentId,
      email: savedProfile.email || savedProfile.Email || defaultStudent.email,
      faculty: savedProfile.faculty || savedProfile.Faculty || defaultStudent.faculty,
      department: savedProfile.department || savedProfile.Department || defaultStudent.department,
      programme: savedProfile.programme || savedProfile.Programme || defaultStudent.programme,
      accountType: savedProfile.accountType || savedProfile.AccountType || defaultStudent.accountType
    }
  })

  const [editing, setEditing] = useState(false)

  // Store original information for Cancel
  const [originalStudent, setOriginalStudent] = useState(student)

  function handleChange(event) {
    const { name, value } = event.target

    setStudent(previous => ({
      ...previous,
      [name]: value
    }))
  }

  // Save updated profile
  function handleSave() {
    localStorage.setItem('studentProfile', JSON.stringify(student))
    setOriginalStudent(student)
    setEditing(false)
    alert(t('Profile updated successfully!'))
  }

  // Cancel editing
  function handleCancel() {
    setStudent(originalStudent)
    setEditing(false)
  }

  return (
    <div className="dashboard">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="sidebar-brand">
          <h2>S.A.M.S.</h2>
          <p>{t('Application Forwarding and Tracking System')}</p>
        </div>

        <div className="sidebar-divider"></div>

        <nav>
          <SidebarLink to="/student-dashboard" icon="dashboard">
            {t('Dashboard')}
          </SidebarLink>
          <SidebarLink to="/submit-application" icon="submit">
            {t('Submit Application')}
          </SidebarLink>
          <SidebarLink to="/student-dashboard#applications" icon="applications">
            {t('My Applications')}
          </SidebarLink>
          <SidebarLink to="/student-profile" icon="profile">
            {t('My Profile')}
          </SidebarLink>
        </nav>

        <SidebarLogoutButton onClick={() => {
            localStorage.removeItem('loggedInUser')
            navigate('/login')
          }}>
          {t('Logout')}
        </SidebarLogoutButton>

        {/* University Logo */}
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

      {/* Main Content */}
      <main className="dashboard-content">

        <div className="dashboard-header">
          <div>
            <h1>{t('My Profile')}</h1>
            <p>{t('View and manage your student information.')}</p>
          </div>
        </div>

        <div className="profile-card">

          {/* Profile Header */}
          <div className="profile-header">
            <div className="profile-avatar">
              {student.fullName.charAt(0).toUpperCase()}
            </div>

            <div>
              <h2>{student.fullName}</h2>
              <p>{t(student.accountType)}</p>
            </div>
          </div>

          {/* Profile Information */}
          <div className="profile-details">

            {Object.entries(student).map(([key, value]) => (
              <div className="detail-item" key={key}>

                <label>
                  {t({
                    fullName: 'Full Name',
                    studentId: 'Student Id',
                    email: 'Email',
                    faculty: 'Faculty',
                    department: 'Department',
                    programme: 'Programme',
                    accountType: 'Account Type'
                  }[key])}
                </label>

                {editing && key !== 'studentId' && key !== 'accountType' ? (
                  <input
                    type="text"
                    name={key}
                    value={value}
                    onChange={handleChange}
                  />
                ) : (
                  <p>{t(value)}</p>
                )}

              </div>
            ))}

          </div>

          {/* Profile Actions */}
          <div className="profile-actions">

            {editing ? (
              <>
                <button
                  className="primary-button"
                  onClick={handleSave}
                >
                  {t('Save Changes')}
                </button>

                <button
                  className="secondary-button"
                  onClick={handleCancel}
                >
                  {t('Cancel')}
                </button>
              </>
            ) : (
              <button
                className="primary-button"
                onClick={() => {
                  setOriginalStudent(student)
                  setEditing(true)
                }}
              >
                {t('Edit Profile')}
              </button>
            )}

          </div>

        </div>

      </main>
    </div>
  )
}

export default StudentProfile

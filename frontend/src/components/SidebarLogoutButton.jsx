import SidebarIcon from './SidebarIcon'

function SidebarLogoutButton({ onClick, children }) {
  return (
    <button className="logout-button" onClick={onClick}>
      <SidebarIcon name="logout" />
      <span>{children}</span>
    </button>
  )
}

export default SidebarLogoutButton

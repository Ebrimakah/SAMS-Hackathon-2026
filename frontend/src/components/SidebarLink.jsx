import { Link } from 'react-router-dom'
import SidebarIcon from './SidebarIcon'

function SidebarLink({ to, href, icon, className = '', children }) {
  const content = (
    <>
      <SidebarIcon name={icon} />
      <span>{children}</span>
    </>
  )

  return to
    ? <Link to={to} className={`sidebar-link ${className}`.trim()}>{content}</Link>
    : <a href={href} className={`sidebar-link ${className}`.trim()}>{content}</a>
}

export default SidebarLink

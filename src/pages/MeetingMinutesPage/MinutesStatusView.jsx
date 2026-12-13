import Icon from './Icon.jsx'
import styles from './MeetingMinutesPage.module.css'

export default function MinutesStatusView({ icon, iconClass = '', logo = false, spinner = false, title, description, badge, children, isError = false }) {
  return (
    <div className={styles.state} role={isError ? 'alert' : 'status'}>
      {logo && <span className={styles.logo} aria-hidden="true">M</span>}
      {spinner ? <span className={styles.spinner} aria-hidden="true" /> : (
        <span className={styles.stateCircle}><Icon name={icon} size={44} className={iconClass} /></span>
      )}
      {title && <p className={styles.stateTitle}>{title}</p>}
      {description && <p className={styles.stateDescription}>{description}</p>}
      {badge && <span className={styles.stateBadge}>{badge}</span>}
      {children}
    </div>
  )
}

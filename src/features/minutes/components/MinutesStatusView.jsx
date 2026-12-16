import Icon from '@/shared/components/Icon'
import Logo from '@/shared/components/Logo'
import styles from '../pages/MeetingMinutesPage.module.css'

export default function MinutesStatusView({ icon, iconClass = '', logo = false, spinner = false, title, description, badge, children, isError = false }) {
  return (
    <div className={styles.state} role={isError ? 'alert' : 'status'}>
      {/* 로고는 꾸밈이라 상태 안내와 함께 읽히지 않게 숨긴다. 요약 중 안내는 요약 상자 밖 문구가 맡는다. */}
      {logo && <span aria-hidden="true"><Logo tone="onLight" withName={false} /></span>}
      {spinner ? <span className={styles.spinner} aria-hidden="true" /> : (
        <span className={`${styles.stateCircle} ${iconClass}`}><Icon name={icon} size={48} /></span>
      )}
      {title && <p className={styles.stateTitle}>{title}</p>}
      {description && <p className={styles.stateDescription}>{description}</p>}
      {badge && <span className={styles.stateBadge}>{badge}</span>}
      {children}
    </div>
  )
}

import Icon from './Icon.jsx'
import styles from './MeetingRecordPage.module.css'

// 회의록 카드 안의 상태 안내: 원 안 아이콘(또는 스피너), 제목, 설명, 안내 배지, 버튼 순서.
export default function RecordStatus({ icon, iconClass = '', spinner = false, title, description, badge, children, isError = false }) {
  return (
    <div className={styles.state} role={isError ? 'alert' : 'status'}>
      {spinner ? <span className={styles.spinner} aria-hidden="true" /> : (
        <span className={styles.stateCircle}><Icon name={icon} size={44} className={iconClass} /></span>
      )}
      <p className={styles.stateTitle}>{title}</p>
      {description && <p className={styles.stateDescription}>{description}</p>}
      {badge && <span className={styles.stateBadge}>{badge}</span>}
      {children}
    </div>
  )
}

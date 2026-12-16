import CountBadge from '../CountBadge'
import Icon from '../Icon'
import styles from './NotificationButton.module.css'

// 헤더의 알림 종(DESIGN.md button-notification). 드롭다운을 열고 닫는 일은 쓰는 쪽이 한다.
// icon·filled·dashboard: 홈 대시보드 헤더(Figma 홈 기본 화면)는 notifications_active(채움 없음)·진한 글자색이다
export default function NotificationButton({ count = 0, expanded, onClick, icon = 'notifications', filled = true, dashboard = false }) {
  const hasUnread = count > 0
  return (
    <button
      type="button"
      className={[styles.button, dashboard && styles.dashboard].filter(Boolean).join(' ')}
      aria-label={hasUnread ? `알림, 읽지 않은 알림 ${count}개` : '알림'}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <Icon name={icon} size={24} filled={filled} />
      {hasUnread && (
        <span className={styles.badge} aria-hidden="true">
          <CountBadge count={count} size="header" />
        </span>
      )}
    </button>
  )
}

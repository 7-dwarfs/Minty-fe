import styles from './NotificationItem.module.css'

// 알림 한 줄. 읽지 않음은 빨간 점 + 굵은 제목, 읽음은 점 없이 보통 제목이며 점 자리를 비워 글자 줄을 맞춘다.
// 목록·읽음 처리는 쓰는 쪽이 맡는다. 드롭다운 전체는 NotificationDropdown을 쓴다.
export default function NotificationItem({ title, meta, unread = false, onClick }) {
  return (
    <button
      type="button"
      className={[styles.item, unread && styles.unread].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.title}>
          {unread && <span className={styles.srOnly}>읽지 않음, </span>}
          {title}
        </span>
        <span className={styles.meta}>{meta}</span>
      </span>
    </button>
  )
}

import styles from './RoleBadge.module.css'

// 내 역할 배지(DESIGN.md badge-role). 「참석자」가 아니라 「참여자」로 쓴다.
const LABELS = {
  host: '주최자',
  attendee: '참여자',
}

export default function RoleBadge({ role = 'attendee' }) {
  return <span className={styles.badge}>{LABELS[role]}</span>
}

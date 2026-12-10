import styles from './MeetingRecordPage.module.css'

// Material Symbols Rounded 글꼴의 아이콘 이름을 그대로 쓴다.
export default function Icon({ name, size = 18, className = '' }) {
  return (
    <span
      className={`${styles.icon} ${className}`}
      style={{ fontSize: size, lineHeight: `${size}px`, width: size, height: size }}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}

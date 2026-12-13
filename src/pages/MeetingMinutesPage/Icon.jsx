import styles from './MeetingMinutesPage.module.css'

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

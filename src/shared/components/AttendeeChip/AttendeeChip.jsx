import Avatar from '../Avatar'
import Icon from '../Icon'
import styles from './AttendeeChip.module.css'

// 참여자 칩(DESIGN.md chip-attendee). onRemove가 있으면 ✕로 뺄 수 있다. 칩 목록은 줄바꿈한다.
export default function AttendeeChip({ name, isHost = false, onRemove }) {
  return (
    <span className={[styles.chip, onRemove && styles.removable].filter(Boolean).join(' ')}>
      <Avatar name={name} size={24} />
      <span className={[styles.name, isHost && styles.hostName].filter(Boolean).join(' ')}>{name}</span>
      {isHost && <span className={styles.host}>주최자</span>}
      {onRemove && (
        <button type="button" className={styles.remove} aria-label={`${name} 빼기`} onClick={onRemove}>
          <Icon name="close" size={16} />
        </button>
      )}
    </span>
  )
}

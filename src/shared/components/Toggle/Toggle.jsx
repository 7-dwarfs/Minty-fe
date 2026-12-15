import styles from './Toggle.module.css'

// 켜기·끄기 스위치(DESIGN.md toggle-photo, 사진 표시). checked 상태는 쓰는 쪽이 관리한다.
export default function Toggle({ checked = false, onChange, label, disabled = false }) {
  return (
    <label className={styles.wrap}>
      <span className={styles.label}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className={[styles.track, checked && styles.on].filter(Boolean).join(' ')}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
      >
        <span className={styles.knob} />
      </button>
    </label>
  )
}

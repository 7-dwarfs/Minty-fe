import styles from './Checkbox.module.css'

// 필터 체크박스(DESIGN.md checkbox-filter). 라벨 전체가 클릭 영역이다.
// 체크 표시는 아이콘 글꼴이 아니라 10×7 체크 그림이다.
export default function Checkbox({ checked = false, onChange, label, disabled = false }) {
  return (
    <label className={[styles.wrapper, disabled && styles.disabled].filter(Boolean).join(' ')}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span className={styles.box} aria-hidden="true">
        <svg className={styles.check} width="10" height="7" viewBox="0 0 10 7" fill="none">
          <path
            d="M1 3.5 3.8 6 9 1"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={styles.label}>{label}</span>
    </label>
  )
}

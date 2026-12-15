import { useId } from 'react'
import styles from './TextField.module.css'

// 라벨 + 입력칸 + 안내·오류 문구(DESIGN.md text-field). 나머지 props(onChange, placeholder, name 등)는 <input>에 넘긴다.
// hint: 입력칸 아래 안내 문구 · error: 오류 문구(있으면 hint 대신 보인다)
// maxLength를 주면 오른쪽 아래에 글자 수(예: 12/30)를 보여 준다(상세 위치·안내 입력칸).
export default function TextField({
  label,
  required = false,
  hint,
  error,
  disabled = false,
  readOnly = false,
  type = 'text',
  value,
  maxLength,
  ...inputProps
}) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint
  const showCount = maxLength !== undefined && typeof value === 'string'

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={[styles.label, disabled && styles.labelDisabled].filter(Boolean).join(' ')}>
        {label}
        {required && !readOnly && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
      </label>
      <input
        {...inputProps}
        id={id}
        type={type}
        className={styles.input}
        value={value}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
      />
      {(message || showCount) && (
        <div className={styles.below}>
          {/* 오류에도 테두리는 회색이다. 오류 문구 앞에 *를 붙이지 않는다(DESIGN.md) */}
          {message && (
            <p id={messageId} className={error ? styles.error : styles.hint}>
              {message}
            </p>
          )}
          {showCount && (
            <span className={styles.count}>
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

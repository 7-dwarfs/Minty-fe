import { useId } from 'react'
import styles from './Textarea.module.css'

// 여러 줄 입력(DESIGN.md textarea). 너비는 부모를 채우고 높이는 고정이다.
// size: 'sm'(72px) · 'md'(112px). 나머지 props는 <textarea>에 넘긴다.
// maxLength를 주면 오른쪽 아래에 글자 수(예: 120/1000)를 보여 준다(TextField와 같다, 회의 예약의 회의 내용).
// maxLength에서 입력이 막히고, 글자 수가 maxLength에 닿으면 숫자를 빨간색으로 바꾼다.
export default function Textarea({
  label,
  required = false,
  hint,
  error,
  disabled = false,
  readOnly = false,
  size = 'md',
  value,
  maxLength,
  ...textareaProps
}) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint
  const showCount = maxLength !== undefined && typeof value === 'string'

  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && !readOnly && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <textarea
        {...textareaProps}
        id={id}
        className={[styles.textarea, styles[size]].join(' ')}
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
          {message && (
            <p id={messageId} className={error ? styles.error : styles.hint}>
              {message}
            </p>
          )}
          {showCount && (
            <span className={[styles.count, value.length >= maxLength && styles.countLimit].filter(Boolean).join(' ')}>
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

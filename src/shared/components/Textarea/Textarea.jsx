import { useId } from 'react'
import styles from './Textarea.module.css'

// 여러 줄 입력(DESIGN.md textarea). 너비는 부모를 채우고 높이는 고정이다.
// size: 'sm'(72px) · 'md'(112px). 나머지 props는 <textarea>에 넘긴다.
export default function Textarea({
  label,
  required = false,
  hint,
  error,
  disabled = false,
  readOnly = false,
  size = 'md',
  ...textareaProps
}) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint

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
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
      />
      {message && (
        <p id={messageId} className={error ? styles.error : styles.hint}>
          {message}
        </p>
      )}
    </div>
  )
}

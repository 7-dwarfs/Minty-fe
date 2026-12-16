import { useId } from 'react';
import styles from './FormField.module.css';

// 회의 예약 폼의 라벨 + 입력 묶음. 공통 TextField·Textarea처럼 라벨을 스스로 갖지 않는 입력(날짜·시간, 참여자, 회의 유형, 회의실)에 쓴다.
// required: 라벨 뒤 빨간 * · optional: 라벨 뒤 회색 (선택) · error: 입력칸 아래 오류 문구
// count: 라벨 뒤에 붙이는 인원 수 같은 보조 글자(예: 1/15) · countNote: count 오른쪽에 붙이는 안내 문구(예: 최대 인원이 찼을 때)
// count·countNote는 Figma에 없는 요소라 모양은 확인 필요
// children은 함수로 넘기면 라벨 id를 받아 aria-labelledby에 쓸 수 있다.
export default function FormField({
  label,
  required = false,
  optional = false,
  count,
  countNote,
  error,
  children,
}) {
  const labelId = useId();
  const errorId = `${labelId}-error`;

  return (
    <div
      className={styles.field}
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
    >
      <span id={labelId} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
        {optional && <span className={styles.optional}>(선택)</span>}
        {count && <span className={styles.count}>{count}</span>}
        {countNote && <span className={[styles.count, styles.countNote].join(' ')}>{countNote}</span>}
      </span>
      {typeof children === 'function' ? children(labelId) : children}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

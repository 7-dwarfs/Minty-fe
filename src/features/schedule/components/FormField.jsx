import { useId } from 'react';
import styles from './FormField.module.css';

// 회의 예약 폼의 라벨 + 입력 묶음. 공통 TextField·Textarea처럼 라벨을 스스로 갖지 않는 입력(날짜·시간, 참여자, 회의 유형, 회의실)에 쓴다.
// required: 라벨 뒤 빨간 * · optional: 라벨 뒤 회색 (선택)
// children은 함수로 넘기면 라벨 id를 받아 aria-labelledby에 쓸 수 있다.
export default function FormField({ label, required = false, optional = false, children }) {
  const labelId = useId();

  return (
    <div className={styles.field} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
        {optional && <span className={styles.optional}>(선택)</span>}
      </span>
      {typeof children === 'function' ? children(labelId) : children}
    </div>
  );
}

import IconButton from '../IconButton';
import styles from './Toast.module.css';

// Figma 560:5255의 흰색 회의 초대 토스트. 데이터 조회·표시 위치·닫힘 상태는 쓰는 쪽에서 맡는다.
export default function Toast({ title, description, onClose, closeLabel = '알림 닫기' }) {
  return (
    <div className={styles.toast} role="status" aria-live="polite" aria-atomic="true">
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <div className={styles.close}>
        <IconButton icon="close" label={closeLabel} size="md" iconSize={20} variant="muted" onClick={onClose} />
      </div>
    </div>
  );
}

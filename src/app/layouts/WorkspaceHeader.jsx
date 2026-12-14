import { Link } from 'react-router';
import styles from './WorkspaceHeader.module.css';

// Figma: Minty/Layout/Header (회의 없음 · 알림 없음)
// 회의실 입장 활성화(진행 중인 회의)와 알림 숫자·드롭다운(F-002-003)은 각 기능 이슈에서 연결한다.
export default function WorkspaceHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.actions}>
        <button type="button" className={styles.joinRoom} disabled>
          <span className={styles.icon20} aria-hidden="true">videocam</span>
          회의실 입장
        </button>
        <div className={styles.divider} />
        <div className={styles.group}>
          <Link to="/meetings/new" className={styles.newMeeting}>
            <span className={styles.icon20} aria-hidden="true">add</span>
            <span className={styles.newMeetingLabel}>새 회의 예약</span>
          </Link>
          <button type="button" className={styles.notification} aria-label="알림">
            <span className={styles.icon24} aria-hidden="true">notifications</span>
          </button>
        </div>
      </div>
    </header>
  );
}

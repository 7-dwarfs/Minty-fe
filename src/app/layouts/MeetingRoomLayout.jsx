import { Outlet } from 'react-router';
import styles from './MeetingRoomLayout.module.css';

export default function MeetingRoomLayout() {
  return (
    <div className={styles.meetingRoomShell}>
      <Outlet />
    </div>
  );
}

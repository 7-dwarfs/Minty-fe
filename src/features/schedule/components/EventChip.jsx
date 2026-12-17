import styles from './EventChip.module.css';
import InvitationStatusBadge from '@/shared/components/InvitationStatusBadge';

// BE eventColor 값 → 일정 색 토큰
const EVENT_COLOR_VARS = {
  GRAY: 'var(--event-gray)',
  MINT: 'var(--event-mint)',
  SKY: 'var(--event-sky)',
  PURPLE: 'var(--event-purple)',
  PINK: 'var(--event-pink)',
  AMBER: 'var(--event-amber)',
};

// 일정 칩(Calendar Event, Month 크기). 주최한 회의(role HOST)만 굵게 쓴다.
export default function EventChip({ meeting, onClick }) {
  const isHost = meeting.role === 'HOST';
  const dotColor = EVENT_COLOR_VARS[meeting.eventColor] ?? EVENT_COLOR_VARS.GRAY;

  return (
    <button
      type="button"
      className={isHost ? `${styles.chip} ${styles.host}` : styles.chip}
      onClick={onClick ? (event) => onClick(meeting, event.currentTarget) : undefined}
    >
      <span className={styles.dot} style={{ backgroundColor: dotColor }} aria-hidden="true" />
      <span className={styles.title}>{meeting.title}</span>
      <InvitationStatusBadge inviteStatus={meeting.inviteStatus} />
    </button>
  );
}

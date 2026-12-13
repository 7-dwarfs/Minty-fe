import Icon from './Icon.jsx'
import { formatMeetingRange, formatParticipants } from './formatMinutesView.js'
import styles from './MeetingMinutesPage.module.css'

const minutesBadges = {
  PENDING: { icon: 'schedule', label: '요약 대기', className: styles.badgeNeutral },
  PROCESSING: { icon: 'autorenew', label: 'AI 요약 중', className: styles.badgeBlue },
  COMPLETED: { icon: 'check_circle', label: 'AI 요약 완료', className: styles.badgeBlue },
  FAILED: { icon: 'error', label: 'AI 요약 실패', className: styles.badgeRed },
}

function StatusBadges({ meeting, minutes }) {
  if (meeting.status === 'SCHEDULED') return <span className={`${styles.badge} ${styles.badgeScheduled}`}>예정됨</span>
  if (meeting.status === 'IN_PROGRESS') return <span className={`${styles.badge} ${styles.badgeLive}`}>진행 중</span>
  const badge = minutesBadges[minutes?.status]
  return (
    <>
      {badge && <span className={`${styles.badge} ${styles.badgeOutline} ${badge.className}`}><Icon name={badge.icon} size={14} />{badge.label}</span>}
      {minutes?.publishedAt && <span className={`${styles.badge} ${styles.badgeOutline} ${styles.badgeDeepMint}`}><Icon name="verified" size={14} />배포됨</span>}
    </>
  )
}

export default function MeetingInfo({ meeting, minutes }) {
  const participants = formatParticipants(meeting.participants)
  return (
    <div className={styles.titleText}>
      <div className={styles.titleLine}>
        <h1>{meeting.title}</h1>
        <StatusBadges meeting={meeting} minutes={minutes} />
      </div>
      <p className={styles.meta}>
        {formatMeetingRange(meeting.startAt, meeting.endAt)}
        {participants && <> <span aria-hidden="true">·</span> 참석자: {participants}</>}
      </p>
    </div>
  )
}

import AiSummaryStatusBadge from '@/shared/components/AiSummaryStatusBadge'
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge'
import MinutesStatusBadge from '@/shared/components/MinutesStatusBadge'
import { formatMeetingRange, formatParticipants } from './formatMinutesView.js'
import styles from './MeetingMinutesPage.module.css'

// API의 회의록 상태를 공통 AI 요약 상태 배지의 status로 옮긴다.
const aiSummaryStatus = {
  PENDING: 'waiting',
  PROCESSING: 'summarizing',
  COMPLETED: 'done',
  FAILED: 'failed',
}

function StatusBadges({ meeting, minutes }) {
  if (meeting.status === 'SCHEDULED') return <MeetingStatusBadge status="scheduled" />
  if (meeting.status === 'IN_PROGRESS') return <MeetingStatusBadge status="live" />
  const status = aiSummaryStatus[minutes?.status]
  return (
    <>
      {status && <AiSummaryStatusBadge status={status} />}
      {minutes?.publishedAt && <MinutesStatusBadge status="published" appearance="subtle" />}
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

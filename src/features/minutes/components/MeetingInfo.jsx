import { Fragment } from 'react'
import AiSummaryStatusBadge from '@/shared/components/AiSummaryStatusBadge'
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge'
import MinutesStatusBadge from '@/shared/components/MinutesStatusBadge'
import { formatHostName, formatMeetingRange, formatParticipants, formatPlace } from '../services/formatMinutesView.js'
import styles from '../pages/MeetingMinutesPage.module.css'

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
  const host = formatHostName(meeting.host)
  const participants = formatParticipants(meeting.participants)
  const place = formatPlace(meeting)
  // 첫 줄은 일시 · 호스트 · 참석자다. 값이 없는 항목은 구분자와 함께 뺀다.
  const metaItems = [
    formatMeetingRange(meeting.startAt, meeting.endAt),
    host && `호스트: ${host}`,
    participants && `참석자: ${participants}`,
  ].filter(Boolean)
  return (
    <div className={styles.titleText}>
      <div className={styles.titleLine}>
        <h1>{meeting.title}</h1>
        <StatusBadges meeting={meeting} minutes={minutes} />
      </div>
      <p className={styles.meta}>
        {metaItems.map((item, index) => (
          <Fragment key={item}>
            {index > 0 && <> <span aria-hidden="true">·</span> </>}
            {item}
          </Fragment>
        ))}
      </p>
      {/* 장소는 다음 줄에 일시와 같은 왼쪽 정렬로 둔다. */}
      {place && <p className={styles.meta}>장소: {place}</p>}
    </div>
  )
}

import { formatMeetingPeriod } from './formatRecord.js'
import styles from './MeetingRecordPage.module.css'

const roleLabels = { HOST: '호스트', ATTENDEE: '참석자' }

export default function MeetingInfo({ meeting }) {
  const participants = meeting.participants ?? []
  return (
    <section className={styles.card} aria-labelledby="meeting-info-title">
      <h2 id="meeting-info-title">회의 정보</h2>
      <dl className={styles.infoGrid}>
        <div><dt>회의명</dt><dd>{meeting.title}</dd></div>
        <div><dt>일시 · 한국 시간</dt><dd>{formatMeetingPeriod(meeting.startAt, meeting.endAt)}</dd></div>
        <div><dt>방식 · 장소</dt><dd>{meeting.meetingType === 'ONLINE' ? '온라인' : '오프라인'} · {meeting.roomName || meeting.location || '온라인'}</dd></div>
        <div><dt>호스트</dt><dd>{meeting.host?.name || '-'}</dd></div>
      </dl>
      <div className={styles.participantSection}>
        <h3>참석자 <span className={styles.count}>{participants.length}명</span></h3>
        {participants.length ? (
          <ul className={styles.participants}>
            {participants.map((participant) => (
              <li key={participant.participantId}>
                <span className={styles.avatar} aria-hidden="true">{participant.name?.slice(0, 1)}</span>
                <span>{participant.name} <span className={styles.role}>{roleLabels[participant.role] || '참석자'}</span></span>
              </li>
            ))}
          </ul>
        ) : <p className={styles.muted}>참석자 정보가 없습니다.</p>}
      </div>
    </section>
  )
}

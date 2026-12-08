import { formatElapsedTime } from './formatRecord.js'
import RecordStatus from './RecordStatus.jsx'
import styles from './MeetingRecordPage.module.css'

export default function TranscriptSection({ transcript }) {
  const status = transcript?.status
  const segments = [...(transcript?.segments ?? [])].sort((a, b) => a.startMs - b.startMs)
  return (
    <section className={styles.card} aria-labelledby="transcript-title">
      <h2 id="transcript-title">회의 내용</h2>
      {status === 'DONE' ? (
        <details className={styles.transcript}>
          <summary>전체 발화 보기 <span className={styles.count}>{segments.length}개 발화</span></summary>
          <ol className={styles.segments}>
            {segments.map((segment) => (
              <li key={segment.segmentId}>
                <div className={styles.speaker}>
                  <strong>{segment.speakerName || '알 수 없는 화자'}</strong>
                  <span className={styles.timestamp} aria-label={`경과 시간 ${formatElapsedTime(segment.startMs)}`}>{formatElapsedTime(segment.startMs)}</span>
                </div>
                <p>{segment.content}</p>
              </li>
            ))}
          </ol>
          {!segments.length && <p className={styles.muted}>등록된 발화가 없습니다.</p>}
        </details>
      ) : status === 'PROCESSING' ? (
        <RecordStatus title="회의 내용을 텍스트로 변환하는 중입니다" />
      ) : status === 'FAILED' ? (
        <RecordStatus title="회의 내용 변환에 실패했습니다" isError />
      ) : <RecordStatus title="아직 녹음된 회의 내용이 없습니다" />}
    </section>
  )
}

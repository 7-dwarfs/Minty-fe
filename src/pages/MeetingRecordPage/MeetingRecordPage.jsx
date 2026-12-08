import { Link, useParams } from 'react-router'
import useMeetingRecord from './useMeetingRecord.js'
import MeetingInfo from './MeetingInfo.jsx'
import MinutesSection from './MinutesSection.jsx'
import TranscriptSection from './TranscriptSection.jsx'
import RecordStatus from './RecordStatus.jsx'
import styles from './MeetingRecordPage.module.css'

function errorTitle(error) {
  if (error?.status === 404) return '회의를 찾을 수 없습니다'
  if (error?.status === 403) return '이 회의의 기록을 볼 권한이 없습니다'
  return '기록을 불러오지 못했습니다'
}

export default function MeetingRecordPage() {
  const { meetingId } = useParams()
  const { record, status, error, reload } = useMeetingRecord(meetingId)

  return (
    <div className={styles.page}>
      <aside className={styles.rail} aria-label="Minty 홈">
        <Link to="/" className={styles.logo} aria-label="Minty 홈으로">M</Link>
        <span className={styles.railLabel} aria-hidden="true">회의 기록</span>
      </aside>
      <div className={styles.workspace}>
        <header className={styles.header}>
          <div className={styles.headingGroup}>
            <Link to="/" className={styles.backLink} aria-label="첫 화면으로 돌아가기">←</Link>
            <div>
              <p className={styles.eyebrow}>회의 기록</p>
              <h1>{record?.meeting.title || '회의 기록 열람'}</h1>
            </div>
          </div>
          {/* TODO(#20): 수정 버튼, TODO(#13): PDF로 저장 버튼을 이 영역에 추가 */}
          <div className={styles.toolbar} data-record-toolbar="" />
        </header>
        <main className={styles.content} aria-busy={status === 'loading'}>
          {status === 'loading' && <section className={styles.card} aria-labelledby="loading-title">
            <h2 id="loading-title">회의 기록 불러오기</h2>
            <RecordStatus title="회의 기록을 불러오는 중입니다" />
          </section>}
          {status === 'error' && <section className={styles.card} aria-labelledby="error-title">
            <h2 id="error-title">회의 기록 안내</h2>
            <RecordStatus title={errorTitle(error)} isError onReload={reload} />
          </section>}
          {status === 'success' && <>
            <MeetingInfo meeting={record.meeting} />
            <MinutesSection minutes={record.minutes} onReload={reload} />
            <TranscriptSection transcript={record.transcript} />
          </>}
        </main>
      </div>
    </div>
  )
}

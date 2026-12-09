import { formatKoreanDate, formatKoreanDateTime } from './formatRecord.js'
import RecordStatus from './RecordStatus.jsx'
import { isMinutesInProgress } from './minutesStatus.js'
import styles from './MeetingRecordPage.module.css'

function MinutesContent({ minutes }) {
  const decisions = [...(minutes.decisions ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
  const actionItems = [...(minutes.actionItems ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)
  return (
    <>
      <div className={styles.minutesBlock}>
        <h3>핵심 요약</h3>
        <p className={styles.summary}>{minutes.summary || '등록된 핵심 요약이 없습니다.'}</p>
      </div>
      <div className={styles.minutesBlock}>
        <h3>주요 결정 사항</h3>
        {decisions.length ? <ol className={styles.decisions}>
          {decisions.map((decision) => <li key={decision.decisionId}>{decision.content}</li>)}
        </ol> : <p className={styles.muted}>등록된 결정 사항이 없습니다.</p>}
      </div>
      <div className={styles.minutesBlock}>
        <h3>실행 과제</h3>
        <div className={styles.tableScroll} tabIndex={0} role="region" aria-label="실행 과제 표">
          <table className={styles.actionTable}>
            <caption className={styles.srOnly}>실행 과제별 담당자와 기한</caption>
            <thead><tr><th scope="col">과제 내용</th><th scope="col">담당자</th><th scope="col">기한</th></tr></thead>
            <tbody>
              {actionItems.map((item) => (
                <tr key={item.actionItemId}>
                  <td>{item.content}</td>
                  <td>{item.assigneeName || '-'}</td>
                  <td>{item.dueDate ? formatKoreanDate(item.dueDate) : '-'}</td>
                </tr>
              ))}
              {!actionItems.length && <tr><td colSpan={3}>등록된 실행 과제가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {minutes.lastEditor && <p className={styles.editInfo}>
        <span>수정됨 ({minutes.lastEditor.name})</span>
        {minutes.updatedAt && <time dateTime={minutes.updatedAt}>{formatKoreanDateTime(minutes.updatedAt)}</time>}
      </p>}
    </>
  )
}

export default function MinutesSection({ minutes, onReload }) {
  const status = minutes?.status
  return (
    <section className={styles.card} aria-labelledby="minutes-title">
      <div className={styles.sectionHeading}>
        <h2 id="minutes-title"><span className={styles.sparkle} aria-hidden="true">✦</span> AI 회의록</h2>
        {status === 'COMPLETED' && <span className={styles.badge}>AI 요약 완료</span>}
      </div>
      {status === 'COMPLETED' ? <MinutesContent minutes={minutes} /> : isMinutesInProgress(status) ? (
        <div className={styles.generation}>
          <RecordStatus title={status === 'PENDING' ? 'AI 회의록 요약을 기다리는 중입니다' : 'AI 회의록을 만드는 중입니다'}>
            완료되면 핵심 요약과 결정 사항, 실행 과제를 확인할 수 있습니다.
          </RecordStatus>
          <button type="button" className={styles.button} onClick={onReload}>새로고침</button>
        </div>
      ) : status === 'FAILED' ? (
        <RecordStatus title="AI 회의록 생성에 실패했습니다" isError onReload={onReload}>잠시 후 다시 조회해 주세요.</RecordStatus>
      ) : (
        <RecordStatus title="아직 생성된 AI 회의록이 없습니다" />
      )}
    </section>
  )
}

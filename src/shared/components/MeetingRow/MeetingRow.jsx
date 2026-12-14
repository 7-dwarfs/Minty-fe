import RoleBadge from '../RoleBadge'
import styles from './MeetingRow.module.css'

// 회의 목록 표의 한 행(DESIGN.md table-meeting-list). 데이터는 props로 받고, 목록 불러오기·이동은 쓰는 쪽이 맡는다.
// 회의명은 회의록 링크다. 옆 > 아이콘은 쓰지 않는다.
// status: 상태 칸에 둘 배지(<MeetingStatusBadge size="table" />, 끝난 회의는 <AiSummaryStatusBadge size="table" />)
// action: 작업 칸에 둘 버튼(<Button size="sm" variant="secondary">일정 보기</Button>, <Button size="sm" variant="live">입장</Button>)
// 콘텐츠 너비 900px 미만의 카드 배치는 회의 목록 화면(기능 폴더)이 정한다.
export default function MeetingRow({ title, onTitleClick, role, location, datetime, status, action }) {
  return (
    <div className={styles.row} role="row">
      <span role="cell">
        <button type="button" className={styles.title} onClick={onTitleClick}>
          {title}
        </button>
      </span>
      <span role="cell">
        <RoleBadge role={role} />
      </span>
      <span role="cell" className={styles.text}>
        {location}
      </span>
      <span role="cell" className={styles.text}>
        {datetime}
      </span>
      <span role="cell">{status}</span>
      <span role="cell" className={styles.action}>
        {action}
      </span>
    </div>
  )
}

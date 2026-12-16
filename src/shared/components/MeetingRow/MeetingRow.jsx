import RoleBadge from '../RoleBadge'
import styles from './MeetingRow.module.css'

// 회의 목록 표의 한 행(DESIGN.md table-meeting-list). 데이터는 props로 받고, 목록 불러오기·이동은 쓰는 쪽이 맡는다.
// 회의명은 회의록 링크다. 옆 > 아이콘은 쓰지 않는다.
// role: 'host' · 'attendee'. 주지 않으면(역할 없음) 역할 칸은 남기고 배지 대신 「—」를 쓴다. RoleBadge 기본값(참여자)으로 그리지 않는다.
// status: 상태 칸에 둘 배지(<MeetingStatusBadge size="table" />, 끝난 회의는 <AiSummaryStatusBadge size="table" />)
// action: 작업 칸에 둘 버튼(<Button size="sm" variant="secondary">일정 보기</Button>, <Button size="sm" variant="live">입장</Button>)
// 콘텐츠 너비 900px 미만의 카드 배치는 회의 목록 화면(기능 폴더)이 정한다.
// 회의명·장소·일시가 칸보다 길면 말줄임표로 자르고, 글자일 때는 마우스를 올리면 전체가 보이게 title을 단다.
const fullText = (value) => (typeof value === 'string' ? value : undefined)

export default function MeetingRow({ title, onTitleClick, role, location, datetime, status, action }) {
  return (
    <div className={styles.row} role="row">
      <span role="cell" className={styles.titleCell}>
        <button type="button" className={styles.title} title={fullText(title)} onClick={onTitleClick}>
          {title}
        </button>
      </span>
      <span role="cell">
        {role ? <RoleBadge role={role} /> : <span className={styles.text}>—</span>}
      </span>
      <span role="cell" className={styles.text} title={fullText(location)}>
        {location}
      </span>
      <span role="cell" className={styles.text} title={fullText(datetime)}>
        {datetime}
      </span>
      <span role="cell">{status}</span>
      <span role="cell" className={styles.action}>
        {action}
      </span>
    </div>
  )
}

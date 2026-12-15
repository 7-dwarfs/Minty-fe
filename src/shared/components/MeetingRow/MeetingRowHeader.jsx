import styles from './MeetingRow.module.css'

const COLUMNS = ['회의명', '내 역할', '장소', '일시', '상태', '작업']

// 회의 목록 표의 머리 줄. filters: 열 이름 옆에 둘 필터 버튼({ '내 역할': <TableFilterButton />, ... })
// 표 전체는 <div role="table">로 감싸 쓴다.
export default function MeetingRowHeader({ filters = {} }) {
  return (
    <div className={[styles.row, styles.header].join(' ')} role="row">
      {COLUMNS.map((column) => (
        <span key={column} role="columnheader" className={styles.headerCell}>
          {column}
          {filters[column]}
        </span>
      ))}
    </div>
  )
}

import styles from './MeetingRow.module.css'

const COLUMNS = ['회의명', '내 역할', '장소', '일시', '상태', '작업']

// 회의 목록 표의 머리 줄. filters: 열 이름 옆에 둘 필터 버튼({ '내 역할': <TableFilterButton />, ... })
// 필터 버튼이 있는 열은 열 이름을 눌러도 그 버튼이 눌린다(키보드는 버튼으로 조작한다).
// sorts: 정렬 중인 열의 방향({ '일시': 'ascending' | 'descending' }). 머리 칸의 aria-sort가 된다.
// 표 전체는 <div role="table">로 감싸 쓴다.
export default function MeetingRowHeader({ filters = {}, sorts = {} }) {
  // 메뉴처럼 body에 띄운 요소의 클릭은 머리 칸 밖이므로 넘기지 않는다.
  const pressFilter = (event) => {
    const cell = event.currentTarget
    if (!cell.contains(event.target) || event.target.closest('button')) return
    cell.querySelector('button')?.click()
  }

  return (
    <div className={[styles.row, styles.header].join(' ')} role="row">
      {COLUMNS.map((column) => (
        <span
          key={column}
          role="columnheader"
          aria-sort={sorts[column]}
          className={[styles.headerCell, filters[column] && styles.headerCellPressable].filter(Boolean).join(' ')}
          onClick={filters[column] ? pressFilter : undefined}
        >
          {column}
          {filters[column]}
        </span>
      ))}
    </div>
  )
}

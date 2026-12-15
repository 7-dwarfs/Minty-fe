import styles from './EmptyState.module.css'

// 빈 화면(DESIGN.md Patterns 빈 화면, minutes-state의 Empty State Desktop·Mobile).
// 정보·상태는 글자만 쓴다는 규칙에 따라 장식 아이콘·그림을 넣지 않는다.
// action: 있을 때만 아래에 두는 버튼 노드(예: <Button size="md">회의 예약</Button>)
// Desktop·Mobile 변형은 화면 폭에 따라 CSS로 바뀐다.
export default function EmptyState({ title, description, action }) {
  return (
    <div className={styles.root}>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}

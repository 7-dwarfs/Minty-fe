import styles from './Card.module.css'

// 내용을 묶는 흰 상자(DESIGN.md card). 흰 면 + 1px 회색 테두리 + LG 모서리 + Elevation/Card 그림자.
// padding: 'md'(24, 기본) · 'sm'(16, 좁은 카드)
// interactive: 누를 수 있는 카드면 true(마우스 올림 그림자 Card Hover)
// strongBorder: 홈 대시보드 진행 중 카드처럼 진한 테두리(Border/Strong)가 필요할 때 true
// noShadow: 그림자 없는 카드가 필요할 때 true(홈 대시보드 #50 전용. 기본값 false라 다른 화면 그림자는 유지)
export default function Card({ padding = 'md', interactive = false, strongBorder = false, noShadow = false, as: Tag = 'div', children }) {
  const className = [
    styles.card,
    styles[padding],
    interactive && styles.interactive,
    strongBorder && styles.strongBorder,
    noShadow && styles.noShadow,
  ]
    .filter(Boolean)
    .join(' ')
  return <Tag className={className}>{children}</Tag>
}

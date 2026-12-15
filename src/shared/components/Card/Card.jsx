import styles from './Card.module.css'

// 내용을 묶는 흰 상자(DESIGN.md card). 흰 면 + 1px 회색 테두리 + LG 모서리 + Elevation/Card 그림자.
// padding: 'md'(24, 기본) · 'sm'(16, 좁은 카드)
// interactive: 누를 수 있는 카드면 true(마우스 올림 그림자 Card Hover)
export default function Card({ padding = 'md', interactive = false, as: Tag = 'div', children }) {
  const className = [styles.card, styles[padding], interactive && styles.interactive]
    .filter(Boolean)
    .join(' ')
  return <Tag className={className}>{children}</Tag>
}

import styles from './Icon.module.css'

// 아이콘 크기는 DESIGN.md 아이콘 단위(12·16·20·24·48) 중 글꼴 토큰 --font-icon-<크기>가 있는 값만 쓴다.
// 크기는 아이콘이 아니라 놓이는 자리로 정한다: 12 배지 옆 · 16 32·40px 버튼과 14px 글자 옆 · 20 48px 버튼·입력칸 · 24 48px 아이콘 단독 버튼
const SIZES = [12, 16, 20, 24, 48]

export default function Icon({ name, size = 20, filled = false }) {
  if (import.meta.env.DEV && !SIZES.includes(size)) {
    console.warn(`Icon: size ${size}에 맞는 글꼴 토큰이 없습니다. ${SIZES.join(', ')} 중 하나를 쓰세요.`)
  }
  const className = [styles.icon, styles[`size${size}`], filled && styles.filled]
    .filter(Boolean)
    .join(' ')
  // Material Symbols는 글자(리거처)로 아이콘을 그리므로, 화면 읽기 프로그램이 이름을 읽지 않게 숨긴다.
  return (
    <span className={className} aria-hidden="true">
      {name}
    </span>
  )
}

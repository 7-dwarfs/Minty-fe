import styles from './Avatar.module.css'

const SIZES = [24, 32, 36]

// 이니셜: 성을 빼고 이름에서 딴다. 36px 아바타는 두 글자(김서연 → 서연), 그보다 작으면 한 글자(김서연 → 서).
// 외자·외국 이름 규칙은 DESIGN.md에 없다 · 확인 필요.
function getInitials(name = '', size) {
  const given = name.length > 1 ? name.slice(1) : name
  return size >= 36 ? given.slice(0, 2) : given.slice(0, 1)
}

// 이름 아바타(Figma에서는 아직 컴포넌트가 아닌 반복 패턴). src가 있으면 사진을 보여 준다.
// tone: 'default'(딥 민트) · 'rail'(사이드바 안, Rail/Active Bg)
export default function Avatar({ name, src, size = 32, tone = 'default' }) {
  if (import.meta.env.DEV && !SIZES.includes(size)) {
    console.warn(`Avatar: size ${size}는 카탈로그에 없는 크기입니다. ${SIZES.join(', ')} 중에서 고르세요.`)
  }
  const className = [styles.avatar, styles[`size${size}`], styles[tone]].join(' ')
  if (src) {
    return <img className={className} src={src} alt={name} />
  }
  return (
    <span className={className} role="img" aria-label={name}>
      {getInitials(name, size)}
    </span>
  )
}

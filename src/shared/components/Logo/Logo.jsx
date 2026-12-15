import mintyName from '@/shared/assets/logo/minty-name.svg'
import mintySymbol from '@/shared/assets/logo/minty-symbol.svg'
import styles from './Logo.module.css'

// 로고(DESIGN.md logo, Minty/Assets/Logo). 로고는 SVG 자산을 내보내 쓰도록 정해져 있다.
// 어두운 바탕(onDark)은 Figma에서 내보낸 심볼·이름 SVG를 쓴다. 흰 바탕(onLight)용 자산은 아직 저장소에 없어
// 같은 크기의 임시 상자에 글자 M을 둔다. 파일을 받으면 onLight도 <img>로 바꾼다 · 확인 필요.
// size: 'md'(사이드바·로그인, 심볼 42px) · 'sm'(접힌 사이드바 자리, 28px)
// withName: 로고 + 이름(처음 보는 화면·사이드바). 좁은 곳은 false(로고만)
// tone: 'onDark'(사이드바 위) · 'onLight'(흰 바탕 위)
export default function Logo({ size = 'md', tone = 'onDark', withName = true }) {
  const className = [styles.logo, styles[size], styles[tone]].join(' ')

  if (tone === 'onDark') {
    return (
      <span className={className} role="img" aria-label="Minty">
        <img className={styles.symbol} src={mintySymbol} alt="" />
        {withName && <img className={styles.nameImage} src={mintyName} alt="" />}
      </span>
    )
  }

  return (
    <span className={className} role="img" aria-label="Minty">
      <span className={styles.mark} aria-hidden="true">
        M
      </span>
      {withName && (
        <span className={styles.name} aria-hidden="true">
          Minty
        </span>
      )}
    </span>
  )
}

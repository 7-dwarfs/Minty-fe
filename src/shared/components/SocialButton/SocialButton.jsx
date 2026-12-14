import styles from './SocialButton.module.css'

// 소셜 로그인 버튼(DESIGN.md button-social). 로그인 요청은 쓰는 쪽이 한다.
// provider: 'github' · 'kakao'
// logo: 브랜드 로고 그림(<img> 또는 <svg>). 브랜드 자산은 각 회사의 파일을 쓰므로 쓰는 쪽이 넣는다.
export default function SocialButton({ provider, logo, onClick, children }) {
  return (
    <button type="button" className={[styles.button, styles[provider]].join(' ')} onClick={onClick}>
      {logo && (
        <span className={styles.logo} aria-hidden="true">
          {logo}
        </span>
      )}
      <span className={styles.label}>{children}</span>
    </button>
  )
}

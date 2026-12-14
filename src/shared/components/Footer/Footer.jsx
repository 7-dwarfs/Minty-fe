import styles from './Footer.module.css'

// 아래쪽 푸터(DESIGN.md footer). 링크 주소는 아직 정하지 않았다 · 확인 필요. 정해지면 쓰는 쪽이 links로 넘긴다.
const DEFAULT_LINKS = [
  { label: '이용약관', href: '#' },
  { label: '개인정보처리방침', href: '#' },
  { label: '고객센터', href: '#' },
]

export default function Footer({ links = DEFAULT_LINKS, copyright = '© 2026 Minty. All rights reserved.' }) {
  return (
    <footer className={styles.footer}>
      <p className={styles.copyright}>{copyright}</p>
      <ul className={styles.links}>
        {links.map((link) => (
          <li key={link.label}>
            <a className={styles.link} href={link.href}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  )
}

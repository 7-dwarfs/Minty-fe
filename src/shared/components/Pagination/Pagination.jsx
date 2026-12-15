import Icon from '../Icon'
import styles from './Pagination.module.css'

// 번호 페이지(DESIGN.md pagination). 번호는 최대 다섯 칸, 숫자와 화살표는 테두리 없이 쓴다.
const WINDOW = 5

function getPages(page, totalPages) {
  const start = Math.max(1, Math.min(page - Math.floor(WINDOW / 2), totalPages - WINDOW + 1))
  const end = Math.min(totalPages, start + WINDOW - 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

export default function Pagination({ page, totalPages, onChange }) {
  return (
    <nav className={styles.pagination} aria-label="페이지 이동">
      <button
        type="button"
        className={styles.arrow}
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onChange?.(page - 1)}
      >
        <Icon name="chevron_left" size={16} />
      </button>
      {getPages(page, totalPages).map((number) => (
        <button
          key={number}
          type="button"
          className={[styles.page, number === page && styles.current].filter(Boolean).join(' ')}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onChange?.(number)}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        className={styles.arrow}
        aria-label="다음 페이지"
        disabled={page >= totalPages}
        onClick={() => onChange?.(page + 1)}
      >
        <Icon name="chevron_right" size={16} />
      </button>
    </nav>
  )
}

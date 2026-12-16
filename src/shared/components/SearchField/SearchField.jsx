import { useId } from 'react'
import Icon from '../Icon'
import styles from './SearchField.module.css'

// 모든 검색 입력칸(DESIGN.md search, search-combobox). 검색 요청은 쓰는 쪽이 한다.
// 돋보기를 누르거나 Enter를 누르면 onSearch(검색어)를 부른다. 글자를 칠 때마다 검색하지 않는다.
// size: 'md'(40px, 목록·대시보드) · 'lg'(48px, 장소·참여자·소속)
// showLabel: 소속 검색처럼 라벨을 화면에 보일 때 true. error: 칸 아래 오류 문구
// staticPreview: 입력·제출 없이 보여 주는 미리보기(홈 대시보드). value를 placeholder처럼 보이고, showClear면 지우기 아이콘도 보인다.
export default function SearchField({
  label = '검색',
  showLabel = false,
  required = false,
  placeholder,
  value,
  onChange,
  onSearch,
  size = 'md',
  error,
  staticPreview = false,
  showClear = false,
}) {
  const id = useId()
  const errorId = `${id}-error`

  function handleSubmit(event) {
    event.preventDefault()
    onSearch?.(value)
  }

  if (staticPreview) {
    return (
      <div className={styles.field}>
        <div className={[styles.box, styles[size], styles.staticBox].join(' ')}>
          <span className={styles.staticIcon} aria-hidden="true">
            <Icon name="search" size={20} />
          </span>
          <span className={styles.staticValue}>{value}</span>
          {showClear && (
            <span className={styles.staticIcon} aria-hidden="true">
              <Icon name="close" size={20} />
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={styles.field}>
      {showLabel && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <form className={[styles.box, styles[size]].join(' ')} role="search" onSubmit={handleSubmit}>
        <button type="submit" className={styles.submit} aria-label="검색">
          <Icon name="search" size={20} />
        </button>
        <input
          id={id}
          type="search"
          className={styles.input}
          aria-label={showLabel ? undefined : label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
      </form>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

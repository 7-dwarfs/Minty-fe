import Icon from '../Icon'
import styles from './ViewToggle.module.css'

// 보기 전환 탭(DESIGN.md toggle-view). 선택은 딥 민트 채움 + 흰 글자, 나머지는 흰 바탕 + 회색 테두리.
// options: [{ value, label, icon }] · icon은 넣지 않아도 된다.
export default function ViewToggle({ options, value, onChange, label = '보기 전환' }) {
  return (
    <div className={styles.group} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={[styles.option, selected && styles.selected].filter(Boolean).join(' ')}
            onClick={() => onChange?.(option.value)}
          >
            {option.icon && <Icon name={option.icon} size={16} />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

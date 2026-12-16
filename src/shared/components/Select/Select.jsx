import Icon from '../Icon'
import styles from './Select.module.css'

// 값 고르기(DESIGN.md select, LG 48px). 브라우저 기본 <select>에 모양만 입혔다.
// label은 화면 읽기 프로그램용 이름이다. 화면의 라벨은 폼이 따로 둔다.
// icon: 앞에 둘 기능 아이콘(시간 schedule 등). options: [{ value, label, disabled }]
// disabled인 항목은 목록에 보이지만 고를 수 없다(예: 회의 예약에서 오늘의 지난 시간). 모양은 쓰는 쪽이 정한다.
// value가 ''이면 아직 고르지 않은 상태로 보고 글자를 placeholder 색(Text/Tertiary)으로 보인다.
// 안내 문구는 options 맨 앞에 { value: '', label: '시작 시간' }처럼 둔다.
// 회의실 목록의 예약 가능(민트)·사용 중(회색) 글자 색은 기본 <select>로 그릴 수 없다(카탈로그 6절).
export default function Select({ label, icon, options, value, onChange, disabled = false, name }) {
  return (
    <div className={[styles.wrap, icon && styles.withIcon].filter(Boolean).join(' ')}>
      {icon && (
        <span className={styles.lead}>
          <Icon name={icon} size={20} />
        </span>
      )}
      <select
        className={[styles.select, value === '' && styles.placeholder].filter(Boolean).join(' ')}
        aria-label={label}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <span className={styles.trail}>
        <Icon name="expand_more" size={20} />
      </span>
    </div>
  )
}

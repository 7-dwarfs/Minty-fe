import Icon from '../Icon'
import styles from './Button.module.css'

// DESIGN.md button-action: Minty/Components/Button 하나를 크기·종류로 나눠 쓴다.
// size: 'sm'(32px, 표 안) · 'md'(40px, 제목 줄·카드 하단) · 'lg'(48px, 폼 저장·모달·새 회의 예약)
// variant: 'primary'(민트, 화면당 하나) · 'secondary' · 'danger'(회의 취소·삭제) · 'live'(회의실 입장)
//          · 'dangerOutline'(위험 테두리) · 'ghost'
// Hover·Focus·Pressed·Disabled는 prop이 아니라 CSS로 처리한다.
// staticPreview: 누를 수 없는 정적 미리보기(홈 대시보드 카드 버튼 등). 버튼 대신 글자로 보여 줘 가짜 포커스 대상을 만들지 않는다.
const ICON_SIZE = { sm: 16, md: 16, lg: 20 }

export default function Button({
  variant = 'primary',
  size = 'md',
  icon,
  trailingIcon,
  type = 'button',
  fullWidth = false,
  disabled = false,
  staticPreview = false,
  onClick,
  children,
}) {
  const className = [styles.button, styles[variant], styles[size], fullWidth && styles.fullWidth]
    .filter(Boolean)
    .join(' ')

  if (staticPreview) {
    return (
      <span className={className}>
        {icon && <Icon name={icon} size={ICON_SIZE[size]} />}
        <span className={styles.label}>{children}</span>
        {trailingIcon && <Icon name={trailingIcon} size={ICON_SIZE[size]} />}
      </span>
    )
  }

  return (
    <button type={type} className={className} disabled={disabled} onClick={onClick}>
      {icon && <Icon name={icon} size={ICON_SIZE[size]} />}
      <span className={styles.label}>{children}</span>
      {trailingIcon && <Icon name={trailingIcon} size={ICON_SIZE[size]} />}
    </button>
  )
}

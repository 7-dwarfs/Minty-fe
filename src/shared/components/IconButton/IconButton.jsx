import Icon from '../Icon'
import styles from './IconButton.module.css'

// 아이콘만 있는 버튼. label은 화면 읽기 프로그램과 툴팁에 쓰므로 꼭 넘긴다.
// size: 'lg'(48px, 아이콘 24) · 'md'(40px, 아이콘 16)
// iconSize: 상자 크기는 두고 아이콘만 바꿀 때. 뒤로가기·모달 닫기는 size="md" iconSize={24}(클릭 영역 40, 아이콘 24)
// variant: 'ghost'(상자 없음) · 'muted'(상자 없는 회색, 모달 닫기 ✕) · 'outline' · 'filled' · 'primary' · 'rail'(사이드바 안)
// DESIGN.md는 Ghost·Filled·Primary·Outline을 적었다. muted·rail은 모달 닫기·사이드바 메뉴 버튼 자리에 맞춰 둔 이름이라 Figma 변형 이름과 같은지 · 확인 필요
// staticPreview: 누를 수 없는 정적 미리보기(홈 대시보드 달력 이동 버튼 등). 버튼 대신 그림으로 보여 준다.
const ICON_SIZE = { lg: 24, md: 16 }

export default function IconButton({
  icon,
  label,
  size = 'lg',
  iconSize,
  variant = 'ghost',
  disabled = false,
  staticPreview = false,
  onClick,
}) {
  if (staticPreview) {
    return (
      <span className={[styles.button, styles[size], styles[variant]].join(' ')} aria-hidden="true">
        <Icon name={icon} size={iconSize ?? ICON_SIZE[size]} />
      </span>
    )
  }

  return (
    <button
      type="button"
      className={[styles.button, styles[size], styles[variant]].join(' ')}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} size={iconSize ?? ICON_SIZE[size]} />
    </button>
  )
}

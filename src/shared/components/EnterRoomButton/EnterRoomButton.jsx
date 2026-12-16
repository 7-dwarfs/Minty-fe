import Icon from '../Icon'
import styles from './EnterRoomButton.module.css'

// 헤더의 회의실 입장 버튼(DESIGN.md button-enter-room).
// active: 진행 중인 회의가 있으면 true(주황), 없으면 false(회색, 누를 수 없음)
// 표 안의 입장 버튼은 이 컴포넌트가 아니라 <Button variant="live" size="sm">을 쓴다.
// showIcon: 모바일 헤더는 아이콘 없이 글자만 쓴다(false)
// dashboard: 홈 대시보드 헤더(Figma 홈 기본 화면)는 아이콘 상자 없이 videocam 아이콘만 둔다
export default function EnterRoomButton({ active = false, showIcon = true, dashboard = false, onClick }) {
  const className = [styles.button, active ? styles.active : styles.inactive].join(' ')
  return (
    <button type="button" className={className} disabled={!active} onClick={onClick}>
      {/* Figma는 카메라 그림(자산)을 쓴다. 자산 파일이 저장소에 없어 아이콘 videocam으로 대신했다 · 확인 필요 */}
      {showIcon &&
        (dashboard ? (
          <Icon name="videocam" size={20} />
        ) : (
          <span className={styles.iconBox} aria-hidden="true">
            <Icon name="videocam" size={20} filled />
          </span>
        ))}
      <span className={styles.label}>회의실 입장</span>
    </button>
  )
}

import Button from '../Button'
import EnterRoomButton from '../EnterRoomButton'
import IconButton from '../IconButton'
import Logo from '../Logo'
import NotificationButton from '../NotificationButton'
import styles from './Header.module.css'

// 위쪽 헤더(DESIGN.md header). 회의·알림 데이터는 props로 받는다(레이아웃이 기능 폴더를 import하지 않게).
// 오른쪽 순서: 데스크톱 회의실 입장 → 새 회의 예약 → 알림 / 모바일(compact) 새 회의 예약 → 회의실 입장 → 알림
// sidebarCollapsed: 사이드바를 접으면 왼쪽에 메뉴 버튼과 로고만 나온다
// notificationPanel: 알림 버튼 아래에 띄울 내용(<NotificationDropdown />). notificationOpen일 때만 보인다
// compact: 모바일 헤더(높이 56, 메뉴 버튼 48×48, 로고 없음, 버튼은 아이콘 없이 글자만)
export default function Header({
  hasLiveMeeting = false,
  onEnterRoom,
  onNewMeeting,
  notificationCount = 0,
  notificationOpen = false,
  onNotificationClick,
  notificationPanel,
  sidebarCollapsed = false,
  onMenuClick,
  compact = false,
}) {
  const enterRoom = <EnterRoomButton active={hasLiveMeeting} showIcon={!compact} onClick={onEnterRoom} />
  const newMeeting = (
    <Button size="lg" icon={compact ? undefined : 'add'} onClick={onNewMeeting}>
      새 회의 예약
    </Button>
  )

  return (
    <header className={[styles.header, compact && styles.compact].filter(Boolean).join(' ')}>
      <div className={styles.start}>
        {compact && <IconButton icon="menu" label="메뉴 열기" size="lg" onClick={onMenuClick} />}
        {!compact && sidebarCollapsed && (
          <>
            <IconButton icon="menu" label="사이드바 펼치기" size="md" iconSize={24} onClick={onMenuClick} />
            <Logo size="sm" tone="onLight" withName={false} />
          </>
        )}
      </div>
      <div className={styles.actions}>
        {compact ? (
          <>
            {newMeeting}
            {enterRoom}
          </>
        ) : (
          <>
            {enterRoom}
            {newMeeting}
          </>
        )}
        <div className={styles.notification}>
          <NotificationButton count={notificationCount} expanded={notificationOpen} onClick={onNotificationClick} />
          {notificationOpen && notificationPanel && <div className={styles.panel}>{notificationPanel}</div>}
        </div>
      </div>
    </header>
  )
}

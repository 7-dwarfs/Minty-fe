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
// dashboard: 홈 대시보드 헤더(Figma 홈 기본 화면). 회의실 입장과 새 회의 예약 사이에 구분선, 버튼 사이 간격 20,
//            새 회의 예약·알림 묶음 간격 12, 입장 아이콘 상자 없음, 알림 종은 notifications_active
// onLogoClick: 넘기면 사이드바를 접었을 때 나오는 로고(M)가 버튼이 된다(대시보드로 이동 등, #125)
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
  onLogoClick,
  compact = false,
  dashboard = false,
}) {
  const enterRoom = (
    <EnterRoomButton
      active={hasLiveMeeting}
      showIcon={!compact}
      dashboard={dashboard}
      staticPreview={dashboard && !onEnterRoom}
      onClick={onEnterRoom}
    />
  )
  const newMeeting = (
    <Button size="lg" icon={compact ? undefined : 'add'} onClick={onNewMeeting}>
      새 회의 예약
    </Button>
  )
  const notification = (
    <div className={styles.notification}>
      <NotificationButton
        count={notificationCount}
        expanded={notificationOpen}
        icon={dashboard ? 'notifications_active' : 'notifications'}
        filled={!dashboard}
        dashboard={dashboard}
        onClick={onNotificationClick}
      />
      {notificationOpen && notificationPanel && <div className={styles.panel}>{notificationPanel}</div>}
    </div>
  )

  return (
    <header className={[styles.header, compact && styles.compact, dashboard && styles.dashboard].filter(Boolean).join(' ')}>
      <div className={styles.start}>
        {compact && <IconButton icon="menu" label="메뉴 열기" size="lg" onClick={onMenuClick} />}
        {!compact && sidebarCollapsed && (
          <>
            <IconButton icon="menu" label="사이드바 펼치기" size="md" iconSize={24} variant="primary" onClick={onMenuClick} />
            {onLogoClick ? (
              // CSS 파일을 고치지 않고 브라우저 기본 버튼 모양(바탕·테두리·여백)만 지운다
              <button
                type="button"
                aria-label="대시보드로 이동"
                onClick={onLogoClick}
                style={{ display: 'flex', padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
              >
                <Logo size="sm" tone="onLight" withName={false} />
              </button>
            ) : (
              <Logo size="sm" tone="onLight" withName={false} />
            )}
          </>
        )}
      </div>
      <div className={styles.actions}>
        {compact ? (
          <>
            {newMeeting}
            {enterRoom}
            {notification}
          </>
        ) : dashboard ? (
          <>
            {enterRoom}
            <span className={styles.divider} aria-hidden="true" />
            <div className={styles.group}>
              {newMeeting}
              {notification}
            </div>
          </>
        ) : (
          <>
            {enterRoom}
            {newMeeting}
            {notification}
          </>
        )}
      </div>
    </header>
  )
}

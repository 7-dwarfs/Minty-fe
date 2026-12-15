import NotificationItem from './NotificationItem.jsx'
import styles from './NotificationDropdown.module.css'

// 알림 드롭다운(DESIGN.md dropdown-notification). 알림 버튼 아래에 두는 위치와 열고 닫기는 쓰는 쪽이 한다.
// items: [{ id, title, meta, unread }] · 비어 있으면 안내 문구를 보여 준다.
// 모바일(헤더 아래 전체 화면 패널) 배치는 쓰는 쪽이 정한다.
export default function NotificationDropdown({
  title = '알림',
  items,
  onItemClick,
  emptyText = '새 알림이 없어요',
}) {
  return (
    <section className={styles.panel} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      {items.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id}>
              <NotificationItem
                title={item.title}
                meta={item.meta}
                unread={item.unread}
                onClick={() => onItemClick?.(item)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

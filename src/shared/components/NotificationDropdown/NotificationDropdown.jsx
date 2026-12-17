import { useState } from 'react'
import Button from '../Button'
import CountBadge from '../CountBadge'
import NotificationItem from './NotificationItem.jsx'
import styles from './NotificationDropdown.module.css'

// 알림 드롭다운(Figma Dropdown / 알림). 알림 버튼 아래에 두는 위치와 열고 닫기는 쓰는 쪽이 한다.
// items: [{ id, title, meta, unread, group }] · 최신순으로 넘긴다. group(예: '오늘', '어제')이 바뀌는 곳마다 소제목을 단다.
// unreadCount: 제목 옆 빨간 숫자(0이면 숫자 없음)
// collapsedCount: 접힌 상태에서 보여 줄 알림 수. 더 많으면 아래에 「모든 알림 보기」·「접기」 버튼이 나온다
// emptyTitle·emptyDescription: 알림이 없을 때 안내
// feedback: 제목과 목록 사이에 넣는 기능 쪽 안내(예: 재조회 실패·재시도). 없으면 표시하지 않는다.
// 모바일(헤더 아래 전체 화면 패널) 배치는 쓰는 쪽이 정한다.
export default function NotificationDropdown({
  title = '알림',
  items,
  unreadCount = 0,
  collapsedCount = 3,
  onItemClick,
  emptyTitle = '새 알림이 없습니다',
  emptyDescription,
  feedback,
}) {
  const [expanded, setExpanded] = useState(false)
  const canExpand = items.length > collapsedCount
  const visibleItems = expanded || !canExpand ? items : items.slice(0, collapsedCount)
  const groups = groupItems(visibleItems)

  return (
    <section className={styles.panel} aria-label={title}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        {unreadCount > 0 && <CountBadge count={unreadCount} label={`읽지 않은 알림 ${unreadCount}개`} />}
      </div>
      {feedback}
      {items.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{emptyTitle}</p>
          {emptyDescription && <p className={styles.emptyDescription}>{emptyDescription}</p>}
        </div>
      ) : (
        <div className={styles.list}>
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              {group.label && <h3 className={styles.groupLabel}>{group.label}</h3>}
              <ul className={styles.items}>
                {group.items.map((item) => (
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
            </section>
          ))}
        </div>
      )}
      {canExpand && (
        <div className={styles.footer}>
          <Button
            variant="ghost"
            size="md"
            fullWidth
            trailingIcon={expanded ? 'expand_less' : 'expand_more'}
            onClick={() => setExpanded((previous) => !previous)}
          >
            {expanded ? '접기' : '모든 알림 보기'}
          </Button>
        </div>
      )}
    </section>
  )
}

// 이어지는 같은 group끼리 묶는다. group이 없으면 소제목 없이 한 묶음이다.
function groupItems(items) {
  const groups = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.label === item.group) last.items.push(item)
    else groups.push({ key: `${groups.length}-${item.group ?? ''}`, label: item.group, items: [item] })
  }
  return groups
}

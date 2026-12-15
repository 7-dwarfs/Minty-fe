import Avatar from '../Avatar'
import styles from './Dropdown.module.css'

// 검색 결과 드롭다운(DESIGN.md dropdown-search · dropdown-affiliation-search · dropdown-place-search).
// type: 'participant'(참여자) · 'affiliation'(소속) · 'place'(장소). 알림 드롭다운은 NotificationDropdown을 쓴다.
// 입력칸 아래에 두는 위치(참여자 8px, 소속 4px)와 열고 닫기, 검색 API 호출은 쓰는 쪽이 한다.
// items
//   participant: [{ id, name, email, avatarSrc }] · selectedIds로 선택 상태를 넘긴다
//   affiliation: [{ id, name }] · note: 목록 아래 안내 문구
//   place: [{ id, name, category, address }]
// context(participant만): 'page'(최대 높이 288) · 'modal'(224). 넘치면 안에서 스크롤한다.
export default function Dropdown({
  type = 'participant',
  caption,
  items,
  selectedIds = [],
  onSelect,
  context = 'page',
  note,
  label = '검색 결과',
}) {
  const panelClass = [styles.panel, type === 'participant' && styles[context]]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={panelClass}>
      {caption && <p className={styles.caption}>{caption}</p>}
      <ul className={[styles.items, styles[type]].join(' ')} aria-label={label}>
        {items.map((item) => (
          <li key={item.id}>
            <Option type={type} item={item} selected={selectedIds.includes(item.id)} onSelect={onSelect} />
          </li>
        ))}
      </ul>
      {type === 'affiliation' && note && <p className={styles.note}>{note}</p>}
    </div>
  )
}

function Option({ type, item, selected, onSelect }) {
  const handleClick = () => onSelect?.(item)

  if (type === 'affiliation') {
    return (
      <button type="button" className={styles.option} onClick={handleClick}>
        {item.name}
      </button>
    )
  }

  if (type === 'place') {
    return (
      <button type="button" className={[styles.option, styles.placeOption].join(' ')} onClick={handleClick}>
        <span className={styles.nameLine}>
          <span className={styles.name}>{item.name}</span>
          <span className={styles.category}>{item.category}</span>
        </span>
        <span className={styles.address}>{item.address}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      className={[styles.option, styles.personOption].join(' ')}
      aria-pressed={selected}
      onClick={handleClick}
    >
      <Avatar name={item.name} src={item.avatarSrc} size={32} />
      <span className={styles.person}>
        <span className={styles.name}>{item.name}</span>
        <span className={styles.email}>{item.email}</span>
      </span>
      {/* 선택 상태·추가 동작의 모양이 DESIGN.md에 없어 글자로 보여 준다 · 확인 필요 */}
      <span className={selected ? styles.selected : styles.add}>{selected ? '선택됨' : '추가'}</span>
    </button>
  )
}

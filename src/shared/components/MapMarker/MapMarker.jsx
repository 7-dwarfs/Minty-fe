import styles from './MapMarker.module.css'

// 지도 위 장소 핀(DESIGN.md map-marker). 기본 32×40, 선택 44×55. 지도에 올리는 일과 정보창은 쓰는 쪽(지도 SDK)이 한다.
export default function MapMarker({ selected = false, label, onClick }) {
  return (
    <button
      type="button"
      className={[styles.marker, selected && styles.selected].filter(Boolean).join(' ')}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className={styles.pin} />
    </button>
  )
}

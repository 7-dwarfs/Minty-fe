import styles from './MapMarker.module.css'
import markerIcon from '@/shared/assets/map-marker.svg'
import selectedMarkerIcon from '@/shared/assets/map-marker-selected.svg'
import cafeMarkerIcon from '@/shared/assets/map-marker-cafe.svg'

// 지도 위 장소 핀. place는 기본 32×40·선택 44×55, cafe는 외부 회의 화면의 커피잔 핀 56×68이다.
// 지도에 올리는 일과 정보창은 쓰는 쪽(지도 SDK)이 한다.
export default function MapMarker({ selected = false, variant = 'place', label, onClick }) {
  const icon = variant === 'cafe' ? cafeMarkerIcon : selected ? selectedMarkerIcon : markerIcon

  return (
    <button
      type="button"
      className={[styles.marker, selected && styles.selected, variant === 'cafe' && styles.cafe].filter(Boolean).join(' ')}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
    >
      <img src={icon} alt="" />
    </button>
  )
}

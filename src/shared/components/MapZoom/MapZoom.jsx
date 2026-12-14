import Icon from '../Icon'
import styles from './MapZoom.module.css'

// 지도 확대·축소 버튼(DESIGN.md map-zoom). 실제 확대는 쓰는 쪽(지도 SDK)이 한다.
export default function MapZoom({ onZoomIn, onZoomOut }) {
  return (
    <div className={styles.control} role="group" aria-label="지도 확대·축소">
      <button type="button" className={styles.button} aria-label="확대" onClick={onZoomIn}>
        <Icon name="add" size={24} />
      </button>
      <span className={styles.divider} aria-hidden="true" />
      <button type="button" className={styles.button} aria-label="축소" onClick={onZoomOut}>
        <Icon name="remove" size={24} />
      </button>
    </div>
  )
}

import MapMarker from '@/shared/components/MapMarker';
import styles from './SelectedPlaceCard.module.css';

// 선택한 장소 카드(DESIGN.md card-selected-place): 위쪽 지도 + 아래 장소명·주소.
// 지도 API 연결은 별도 이슈다. 지금은 지도 자리에 회색 면과 선택된 핀만 보여 주고,
// 핀이 눌리거나 포커스를 받지 않게 지도 자리 전체를 inert로 둔다.
export default function SelectedPlaceCard({ place }) {
  return (
    <div className={styles.card}>
      <div className={styles.map} inert aria-hidden="true">
        <MapMarker selected label={place.name} />
      </div>
      <div className={styles.info}>
        <p className={styles.name}>{place.name}</p>
        <p className={styles.address}>{place.address}</p>
      </div>
    </div>
  );
}

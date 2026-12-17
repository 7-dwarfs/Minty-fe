import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MapMarker from '@/shared/components/MapMarker';
import MapZoom from '@/shared/components/MapZoom';
import { loadNaverMap, onNaverMapAuthFailure } from '../utils/loadNaverMap.js';
import styles from './SelectedPlaceCard.module.css';

// 처음 보이는 확대 단계. 16은 핀 주변 골목·건물·가게 이름이 보이는 정도다(Figma 외부 회의 화면과 비슷).
const INITIAL_ZOOM = 16;

// 커피잔 핀(56×68)의 흰 테두리 아래 끝을 장소 좌표에 맞춘다. 아래 여백은 그림자다.
const MARKER_ANCHOR = { x: 28, y: 65 };

// 선택한 장소 카드(DESIGN.md card-selected-place): 위쪽 지도 + 아래 장소명·주소.
// 고른 장소의 좌표(place.lat, place.lng)로 네이버 지도와 핀을 보여 준다. 장소가 바뀌면 지도를 새로 만들지 않고 중심과 핀만 옮긴다.
// 지도를 못 쓰면(Client ID 없음, 스크립트 실패, 인증 실패, 좌표 없음) 회색 면 + 핀 자리 표시를 보여 준다.
export default function SelectedPlaceCard({ place, compact = false }) {
  const mapElementRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  // 공통 MapMarker를 네이버 지도 마커 안에 그리기 위한 칸. 지도는 이 칸을 마커 모양으로 쓴다.
  const [markerElement] = useState(() => {
    const element = document.createElement('div');
    // 핀은 눌러도 하는 일이 없어 포커스를 받지 않게 한다.
    element.inert = true;
    return element;
  });
  const [mapStatus, setMapStatus] = useState('loading');

  const hasPosition = Number.isFinite(place.lat) && Number.isFinite(place.lng);

  // 지도는 처음 한 번만 만든다.
  useEffect(() => {
    if (!hasPosition) return undefined;
    let cancelled = false;

    const stopListening = onNaverMapAuthFailure(() => setMapStatus('failed'));

    loadNaverMap()
      .then((maps) => {
        if (cancelled || mapRef.current) return;
        const position = new maps.LatLng(place.lat, place.lng);
        mapRef.current = new maps.Map(mapElementRef.current, {
          center: position,
          zoom: INITIAL_ZOOM,
          // 확대·축소는 공통 MapZoom으로 한다. 폼을 스크롤하다 지도가 확대되지 않게 휠 확대는 끈다.
          zoomControl: false,
          scrollWheel: false,
        });
        markerRef.current = new maps.Marker({
          position,
          map: mapRef.current,
          icon: { content: markerElement, anchor: new maps.Point(MARKER_ANCHOR.x, MARKER_ANCHOR.y) },
        });
        setMapStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setMapStatus('failed');
      });

    return () => {
      cancelled = true;
      stopListening();
    };
    // 장소가 바뀔 때의 이동은 아래 효과가 한다. 여기서는 처음 한 번만 만든다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPosition]);

  // 다른 장소를 고르면 중심과 핀을 그 장소로 옮긴다.
  useEffect(() => {
    if (mapStatus !== 'ready' || !hasPosition) return;
    const position = new window.naver.maps.LatLng(place.lat, place.lng);
    mapRef.current.setCenter(position);
    mapRef.current.setZoom(INITIAL_ZOOM);
    markerRef.current.setPosition(position);
  }, [mapStatus, hasPosition, place.lat, place.lng]);

  // 카드가 사라지면 지도를 정리한다.
  useEffect(
    () => () => {
      markerRef.current?.setMap(null);
      mapRef.current?.destroy();
      mapRef.current = null;
      markerRef.current = null;
    },
    [],
  );

  function zoomBy(step) {
    const map = mapRef.current;
    if (map) map.setZoom(map.getZoom() + step, true);
  }

  const showMap = hasPosition && mapStatus !== 'failed';

  return (
    <div className={[styles.card, compact && styles.compact].filter(Boolean).join(' ')}>
      {showMap ? (
        <div className={styles.map}>
          <div ref={mapElementRef} className={styles.mapCanvas} aria-label={`${place.name} 위치 지도`} role="img" />
          {mapStatus === 'ready' && !compact && (
            <div className={styles.zoom}>
              <MapZoom onZoomIn={() => zoomBy(1)} onZoomOut={() => zoomBy(-1)} />
            </div>
          )}
          {createPortal(<MapMarker selected variant="cafe" label={place.name} />, markerElement)}
        </div>
      ) : (
        // 지도 자리 표시: 핀이 눌리거나 포커스를 받지 않게 전체를 inert로 둔다.
        <div className={[styles.map, styles.placeholder].join(' ')} inert aria-hidden="true">
          <MapMarker selected variant="cafe" label={place.name} />
        </div>
      )}
      <div className={styles.info}>
        <p className={styles.name}>{place.name}</p>
        <p className={styles.address}>{place.address}</p>
      </div>
    </div>
  );
}

// 장소 검색 API 연동 전까지 쓰는 임시 데이터. 공통 Dropdown type="place"의 항목 모양({ id, name, category, address })에
// 지도 표시용 위도(lat)·경도(lng)를 더했다. 좌표는 주소 근처의 대략적인 값이다.
// 연동하면 이 파일을 지운다.
export const mockPlaces = [
  { id: 'place-1', name: '그린빈 스터디카페 강남점', category: '스터디카페', address: '서울 강남구 테헤란로 152', lat: 37.5000, lng: 127.0365 },
  { id: 'place-2', name: '그린빈 스터디카페 역삼점', category: '스터디카페', address: '서울 강남구 역삼로 180', lat: 37.4953, lng: 127.0394 },
  { id: 'place-3', name: '모아 스터디룸 선릉', category: '스터디룸', address: '서울 강남구 선릉로 428', lat: 37.5046, lng: 127.0489 },
  { id: 'place-4', name: '카페 온더테이블', category: '카페', address: '서울 강남구 강남대로 396', lat: 37.4979, lng: 127.0276 },
  { id: 'place-5', name: '스페이스 미팅룸 판교', category: '공유오피스', address: '경기 성남시 분당구 판교역로 166', lat: 37.3947, lng: 127.1112 },
  { id: 'place-6', name: '카페 하루 홍대점', category: '카페', address: '서울 마포구 양화로 160', lat: 37.5571, lng: 126.9245 },
  { id: 'place-7', name: '모아 스터디룸 신촌', category: '스터디룸', address: '서울 서대문구 연세로 12', lat: 37.5566, lng: 126.9368 },
];

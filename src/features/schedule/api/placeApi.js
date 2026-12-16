import { mockPlaces } from './mockPlaces.js';

// 장소명 또는 주소에 검색어가 들어간 외부 장소 목록을 받는다.
// 지금은 임시 데이터를 돌려준다. 지도·장소 검색 API를 붙이는 이슈에서 실제 검색으로 바꾼다.
export async function searchPlaces(keyword) {
  const normalized = keyword.trim().toLowerCase();
  if (normalized === '') return [];

  return mockPlaces.filter(
    (place) => place.name.toLowerCase().includes(normalized) || place.address.toLowerCase().includes(normalized),
  );
}

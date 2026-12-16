import { apiClient } from '@/shared/api/client.js';

// 장소명 또는 주소에 검색어가 들어간 외부 장소 목록을 받는다.
export async function searchPlaces(keyword) {
  const normalized = keyword.trim();
  if (normalized === '') return [];

  const response = await apiClient.get('/meetings/places', { params: { keyword: normalized } });
  const places = response.data.data;
  if (!Array.isArray(places)) throw new Error('장소 검색 응답 형식이 올바르지 않습니다.');

  return places.map((place) => ({
    id: JSON.stringify([place.name, place.address, place.latitude, place.longitude]),
    name: place.name,
    address: place.address,
    lat: place.latitude,
    lng: place.longitude,
  }));
}

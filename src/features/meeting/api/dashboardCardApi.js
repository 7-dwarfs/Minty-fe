import { apiClient } from '@/shared/api';
import { getDashboardCardsMock } from './mockDashboardCards.js';

// 홈 대시보드 회의 카드 조회. 응답은 { status, data, message }이고 카드 목록은 data 배열이다.
// 서버가 시작 시각 순으로 정렬해 주므로 다시 정렬하지 않는다.
// 인증(Bearer)과 토큰 만료 401 처리는 공통 apiClient가 맡는다.
export async function getDashboardCards({ signal } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return getDashboardCardsMock({ signal });
  }

  const response = await apiClient.get('/overview/dashboard/card', { signal });
  const cards = response.data?.data;
  // 프록시 설정이 틀려 HTML을 받는 경우 등 배열이 아니면 화면이 깨지지 않게 오류로 바꾼다.
  if (!Array.isArray(cards)) {
    throw Object.assign(new Error('서버 응답을 읽지 못했습니다.'), {
      status: response.status,
      code: 'INVALID_RESPONSE',
    });
  }
  return cards;
}

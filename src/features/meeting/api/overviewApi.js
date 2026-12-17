import client, { toApiError, unwrapApiResponse } from '@/features/minutes/api/client.js'
import { FETCH_PAGE_SIZE, loadAllMeetings } from '../services/overview.js'

// 탭별 회의 목록 경로. 서버가 JWT의 로그인 회원을 기준으로 회의를 고르므로 회원 번호는 보내지 않는다.
const OVERVIEW_PATHS = {
  all: '/overview',
  me: '/overview/me',
  department: '/overview/department',
}

// page는 서버 기준(0부터)이다. sort(sortBy·direction), absentOnly, keyword(앞뒤 공백을 뺀 검색어)는 고를 때만 보낸다.
// 검색·걸러 내기 → 정렬 → 쪽 나누기는 서버가 전체 데이터에서 한다. 화면은 받은 쪽을 그대로 그린다.
export async function getOverviewMeetings({ tab, page, size, sort = null, absentOnly = false, keyword = '' }, { signal } = {}) {
  const params = { page, size }
  if (sort) {
    params.sortBy = sort.sortBy
    params.direction = sort.direction
  }
  if (absentOnly) params.absentOnly = true
  const trimmed = typeof keyword === 'string' ? keyword.trim() : ''
  if (trimmed) params.keyword = trimmed
  try {
    const response = await client.get(OVERVIEW_PATHS[tab], { params, signal })
    const pageData = unwrapApiResponse(response)
    if (!Array.isArray(pageData?.content) || !Number.isInteger(pageData.totalPages)) {
      throw toApiError({ status: response.status, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다' })
    }
    return pageData
  } catch (error) {
    throw toApiError(error)
  }
}

// 전체 회의 목록 화면용: 회사의 모든 회의를 쪽 크기 FETCH_PAGE_SIZE로 받고, 남는 쪽이 있으면 이어서 받아 한 배열로 돌려준다.
// 거르기·정렬·쪽 나누기·탭 건수는 화면이 이 배열로 계산한다(services/overview.js). 서버 기본 순서·조건 없이 요청한다.
export function getAllOverviewMeetings({ signal } = {}) {
  return loadAllMeetings((page) => getOverviewMeetings({ tab: 'all', page, size: FETCH_PAGE_SIZE }, { signal }), { signal })
}

import client, { toApiError, unwrapApiResponse } from './client.js'
import { getMeetingMinutesMock } from '../mocks/meetingMinutesMock.js'

export async function getMeetingMinutes(meetingId, { signal } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return getMeetingMinutesMock(meetingId, { signal })
  }

  try {
    const response = await client.get(
      `/meetings/${encodeURIComponent(meetingId)}/minutes`,
      { signal },
    )
    const minutesView = unwrapApiResponse(response)
    // 성공 봉투라도 회의 정보가 없으면 화면이 깨지지 않게 응답 형식 오류로 바꾼다.
    if (!minutesView?.meeting) {
      throw toApiError({ status: response.status, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다' })
    }
    return minutesView
  } catch (error) {
    // 공통 클라이언트가 정규화한 취소도 toApiError가 원래 취소 오류로 돌려준다.
    throw toApiError(error)
  }
}

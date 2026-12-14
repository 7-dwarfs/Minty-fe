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
    return unwrapApiResponse(response)
  } catch (error) {
    // 공통 클라이언트가 정규화한 취소도 toApiError가 원래 취소 오류로 돌려준다.
    throw toApiError(error)
  }
}

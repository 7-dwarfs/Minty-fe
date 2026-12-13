import axios from 'axios'
import client, { toApiError, unwrapApiResponse } from './client.js'
import { getMeetingMinutesMock } from '../mocks/meetingMinutesMock.js'

export async function getMeetingMinutes(meetingId, { signal } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return getMeetingMinutesMock(meetingId, { signal })
  }

  try {
    const response = await client.get(
      `/api/meetings/${encodeURIComponent(meetingId)}/minutes`,
      { signal },
    )
    return unwrapApiResponse(response)
  } catch (error) {
    if (axios.isCancel(error)) throw error
    throw toApiError(error)
  }
}

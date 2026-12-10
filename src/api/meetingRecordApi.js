import axios from 'axios'
import client, { toApiError, unwrapApiResponse } from './client.js'
import { getMeetingRecordMock } from '../mocks/meetingRecordMock.js'

export async function getMeetingRecord(meetingId, { signal } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return getMeetingRecordMock(meetingId, { signal })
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

import client, { toApiError, unwrapApiResponse } from './client.js'
import { saveMinutesContentMock } from '../mocks/meetingMinutesMock.js'
import { minutesPanelMock } from '../mocks/meetingMinutesMock.js'

async function panelRequest(meetingId, method, path, payload, params, extra) {
  if (import.meta.env.VITE_USE_MOCK === 'true') return minutesPanelMock(meetingId, method, path, payload, params)
  try {
    const response = await client.request({ method, url: `/meetings/${encodeURIComponent(meetingId)}/minutes/${path}`, data: payload, params, ...extra })
    return response.status === 204 ? null : unwrapApiResponse(response)
  } catch (error) {
    throw toApiError(error)
  }
}

export const getMinutesComments = (id) => panelRequest(id, 'GET', 'comments')
export const createMinutesComment = (id, payload) => panelRequest(id, 'POST', 'comments', payload)
export const replyMinutesComment = (id, commentId, body) => panelRequest(id, 'POST', `comments/${encodeURIComponent(commentId)}/replies`, { body })
export const deleteMinutesComment = (id, commentId) => panelRequest(id, 'DELETE', `comments/${encodeURIComponent(commentId)}`)
export const getMinutesRevisions = (id, params) => panelRequest(id, 'GET', 'revisions', undefined, params)
export const getMinutesRevision = (id, no, compareTo) => panelRequest(id, 'GET', `revisions/${no}`, undefined, compareTo > 0 ? { compareTo } : undefined)
export const restoreMinutesRevision = (id, no, baseVersion) => panelRequest(id, 'POST', `revisions/${no}/restore`, { baseVersion })
// 탭을 닫거나 새로 고칠 때도 요청이 끝까지 가도록 fetch의 keepalive로 보낸다.
export const saveMinutesEditHistory = (id) => panelRequest(id, 'POST', 'revisions', undefined, undefined, { adapter: 'fetch', fetchOptions: { keepalive: true } })
export const publishMinutes = (id, baseVersion) => panelRequest(id, 'POST', 'publish', { baseVersion })

export async function saveMinutesContent(meetingId, payload) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return saveMinutesContentMock(meetingId, payload)
  }

  try {
    const response = await client.patch(
      `/meetings/${encodeURIComponent(meetingId)}/minutes`,
      payload,
    )
    return unwrapApiResponse(response)
  } catch (error) {
    throw toApiError(error)
  }
}

export async function reportMinutesPresence(meetingId, payload, { signal, keepalive = false } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') return []
  try {
    const response = await client.post(`/meetings/${encodeURIComponent(meetingId)}/minutes/presence`, payload, {
      signal,
      timeout: 5000,
      ...(keepalive ? { adapter: 'fetch', fetchOptions: { keepalive: true } } : {}),
    })
    const data = unwrapApiResponse(response)
    if (!Array.isArray(data)) throw toApiError({ status: response.status, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다' })
    return data
  } catch (error) {
    throw toApiError(error)
  }
}

import axios from 'axios'
import { apiClient } from '../shared/api/index.js'

// TODO(#7): 로그인 연동 후 Authorization 헤더(JWT)로 교체
// 완료(#19, BE #91·#46): X-Member-Id와 VITE_DEV_MEMBER_ID를 쓰지 않는다. 공통 apiClient가 setAuthTokenGetter에 등록된
// getter를 요청마다 읽어 Authorization: Bearer를 붙이며, getter 등록과 401 처리기 연결은 로그인 FE #5가 맡는다.
// 공통 인스턴스에 인터셉터를 더하지 않고 회의록 응답 처리는 아래 함수에서만 한다.
const client = apiClient

// 공통 apiClient의 normalizeApiError 결과인지 확인한다. 정규화 전 Axios 오류는 raw에 남아 있다.
function isSharedApiError(error) {
  return typeof error?.isNetworkError === 'boolean' && Object.hasOwn(error, 'raw')
}

function canceledErrorOf(error) {
  if (axios.isCancel(error)) return error
  if (isSharedApiError(error) && axios.isCancel(error.raw)) return error.raw
  return null
}

function contentTypeOf(headers) {
  const value = typeof headers?.get === 'function' ? headers.get('content-type') : headers?.['content-type']
  return String(value ?? '').split(';')[0].trim().toLowerCase()
}

// 프록시나 잘못된 접두사로 받은 HTML 페이지를 회의록 데이터로 쓰지 않는다.
function rejectHtmlResponse(response) {
  const responseType = response.config?.responseType
  const expectsJson = !responseType || responseType === 'json'
  if (!expectsJson || contentTypeOf(response.headers) !== 'text/html') return
  const path = response.config ? new URL(client.getUri(response.config), 'http://localhost').pathname : '(unknown)'
  const error = toApiError({
    status: response.status,
    code: 'API_RESPONSE_NOT_JSON',
    message: `Expected JSON but received HTML for ${path}. Check the /api prefix, dev proxy, and VITE_API_BASE_URL.`,
  })
  if (import.meta.env.DEV) console.error(error)
  throw error
}

// 취소는 원래 취소 오류를 그대로 돌려줘 일반 조회 오류로 포장하지 않는다.
// 공통 정규화 뒤에도 HTTP 상태, data.code, data.detail과 응답 없는 오류의 Axios 코드를 보존한다.
export function toApiError(error) {
  const canceled = canceledErrorOf(error)
  if (canceled) return canceled
  if (typeof error.status === 'number' && typeof error.code === 'string'
    && typeof error.message === 'string' && Object.hasOwn(error, 'detail')) return error
  const source = isSharedApiError(error) && error.raw && typeof error.raw === 'object' ? error.raw : error
  const response = error.response ?? source.response
  const body = response?.data
  return {
    status: response?.status ?? source.status ?? 0,
    code: body?.data?.code ?? source.code ?? 'UNKNOWN_ERROR',
    message: body?.message ?? source.message ?? '요청을 처리하지 못했습니다',
    detail: body?.data?.detail ?? null,
  }
}

export function unwrapApiResponse(response) {
  rejectHtmlResponse(response)
  const body = response.data
  if (typeof body?.status !== 'number') {
    throw toApiError({ status: response.status, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다' })
  }
  if (body.status >= 400) {
    throw toApiError({ response: { status: body.status, data: body } })
  }
  return body.data
}

export default client

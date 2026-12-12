import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
})

client.interceptors.request.use((config) => {
  // TODO(#7): 로그인 연동 후 Authorization 헤더(JWT)로 교체
  if (import.meta.env.VITE_DEV_MEMBER_ID) {
    config.headers.set('X-Member-Id', import.meta.env.VITE_DEV_MEMBER_ID)
  }
  return config
})

export function toApiError(error) {
  if (typeof error.status === 'number' && typeof error.code === 'string'
    && typeof error.message === 'string' && Object.hasOwn(error, 'detail')) return error
  const body = error.response?.data
  return {
    status: error.response?.status ?? error.status ?? 0,
    code: body?.data?.code ?? error.code ?? 'UNKNOWN_ERROR',
    message: body?.message ?? error.message ?? '요청을 처리하지 못했습니다',
    detail: body?.data?.detail ?? null,
  }
}

export function unwrapApiResponse(response) {
  const body = response.data
  // 서버가 꺼져 있으면 개발 서버가 HTML을 200으로 돌려준다.
  if (typeof body?.status !== 'number') {
    throw toApiError({ status: response.status, code: 'INVALID_RESPONSE', message: '서버 응답을 읽지 못했습니다' })
  }
  if (body.status >= 400) {
    throw toApiError({ response: { status: body.status, data: body } })
  }
  return body.data
}

export default client

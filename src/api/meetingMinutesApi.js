import client, { toApiError, unwrapApiResponse } from './client.js'
import { exportMeetingMinutesPdfMock, getMeetingMinutesMock } from '../mocks/meetingMinutesMock.js'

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

function headerOf(headers, name) {
  const value = typeof headers?.get === 'function' ? headers.get(name) : headers?.[name]
  return String(value ?? '')
}

// PDF는 바이트(arraybuffer)로 받는다. 실패 응답은 서버가 JSON 봉투로 주므로, 공통 응답 인터셉터가 보기 전에 글자로 풀어 JSON으로 바꾼다.
// 그래야 공통 401 처리(TOKEN_EXPIRED, INVALID_TOKEN이면 토큰 삭제와 로그인 이동)와 toApiError가 JSON 요청과 같이 data.code를 읽는다.
// JSON이 아니면(프록시의 HTML 502 등) 글자 그대로 두어 Axios 오류 코드로 처리되게 한다. 성공 응답은 바이트 그대로 둔다.
function decodeErrorBody(data, headers, status) {
  if (status >= 200 && status < 300) return data
  if (!(data instanceof ArrayBuffer) && !ArrayBuffer.isView(data)) return data
  const text = new TextDecoder().decode(data)
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// Content-Disposition의 파일 이름. filename*(UTF-8 퍼센트 인코딩)를 먼저 읽고, 없거나 풀지 못하면 filename="…"을 읽는다.
// Spring은 UTF-8 이름의 filename에 RFC 2047 표기(=?UTF-8?Q?…?=)를 넣으므로 그 값은 파일 이름으로 쓰지 않는다.
// 다른 출처의 API가 Access-Control-Expose-Headers로 이 헤더를 열지 않으면 읽을 수 없어 null이다.
function filenameFromDisposition(header) {
  if (!header) return null
  const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header)?.[1]
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim())
    } catch {
      // 풀 수 없으면 filename으로 넘어간다.
    }
  }
  // 따옴표 안의 값은 ;와 \"를 포함할 수 있다. 따옴표가 없으면 ;에서 끝난다.
  const match = /(?:^|[;\s])filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^";\s][^;]*))/i.exec(header)
  const plain = (match?.[1] !== undefined ? match[1].replace(/\\(.)/g, '$1') : match?.[2])?.trim()
  return plain && !plain.startsWith('=?') ? plain : null
}

const invalidExportResponse = (status, message) => ({ status, code: 'INVALID_EXPORT_RESPONSE', message, detail: null })

// 배포된 회의록의 서버 PDF(BE #51)를 받는다. 돌려주는 값은 { blob, filename }이고 filename은 헤더에 없으면 null이다.
export async function exportMeetingMinutesPdf(meetingId, { signal } = {}) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    return exportMeetingMinutesPdfMock(meetingId, { signal })
  }

  try {
    // baseURL이 /api를 포함하므로 요청 경로에는 /api를 다시 쓰지 않는다.
    const response = await client.get(
      `/meetings/${encodeURIComponent(meetingId)}/minutes/export`,
      { params: { format: 'pdf' }, responseType: 'arraybuffer', transformResponse: [decodeErrorBody], signal },
    )
    // 프록시의 HTML 오류 페이지나 빈 본문을 PDF 파일로 저장하지 않는다.
    if (!headerOf(response.headers, 'content-type').toLowerCase().includes('application/pdf')) {
      throw invalidExportResponse(response.status, 'PDF 응답이 아닙니다')
    }
    if (!response.data?.byteLength) {
      throw invalidExportResponse(response.status, '빈 PDF 응답입니다')
    }
    return {
      blob: new Blob([response.data], { type: 'application/pdf' }),
      filename: filenameFromDisposition(headerOf(response.headers, 'content-disposition')),
    }
  } catch (error) {
    throw toApiError(error)
  }
}

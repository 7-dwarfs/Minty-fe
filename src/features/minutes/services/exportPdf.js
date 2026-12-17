// PDF 내려받기 실패 문구는 HTTP 숫자가 아니라 data.code로 고른다. 401만은 code(UNAUTHORIZED, TOKEN_EXPIRED, INVALID_TOKEN 등)와
// 관계없이 로그인 안내로 모은다(열람 오류 문구 minutesErrorText.js와 같은 규칙).
const errorMessages = {
  INVALID_INPUT: '요청이 올바르지 않아 내보낼 수 없어요.',
  UNAUTHORIZED: '로그인이 필요해요. 다시 로그인한 뒤 이용해 주세요.',
  MEETING_ACCESS_DENIED: '이 회의록을 내보낼 권한이 없어요.',
  MEETING_NOT_FOUND: '회의를 찾을 수 없어요.',
  MINUTES_NOT_READY: '회의록이 아직 완성되지 않아 내보낼 수 없어요.',
  MINUTES_NOT_PUBLISHED: '배포된 회의록만 PDF로 내보낼 수 있어요.',
}
const fallbackMessage = 'PDF를 내보내지 못했어요. 잠시 후 다시 시도해 주세요.'

export function exportErrorMessage(error) {
  if (error?.status === 401) return errorMessages.UNAUTHORIZED
  return errorMessages[error?.code] ?? fallbackMessage
}

// 요청 중단(AbortController)으로 생긴 오류인지. Axios의 CanceledError와 표준 AbortError(목업 포함)를 같이 본다.
export function isCancelledExport(error) {
  return error?.name === 'CanceledError' || error?.name === 'AbortError' || error?.code === 'ERR_CANCELED'
}

// 열람 응답(GET /minutes의 data)으로 판단한다. 완료·본문·배포가 모두 있어야 켠다. 최종 판단은 서버가 다시 한다.
export function canExportPdf(minutesView) {
  const minutes = minutesView?.minutes
  return minutes?.status === 'COMPLETED' && Boolean(minutes.content) && Boolean(minutes.publishedAt)
}

const ROW_ROLES = ['HOST', 'ATTENDEE']

// 회의 목록 행(GET /api/overview, /me, /department의 data.content[] 항목)은 열람 응답과 모양이 달라 따로 판단한다.
// 배포 여부는 목록 응답의 minutesPublished로 알고, true로 온 행만 허용한다(필드가 없으면 배포 전으로 본다). 내 역할(주최자·수락한 참여자)이 없는 회의는
// 서버가 내보내기를 거절하므로 막는다(목록의 다른 작업 버튼과 같은 규칙).
export function canExportMeetingRowPdf(row) {
  // 회의 번호는 서버의 Long이라 JSON 숫자로 온다.
  return Number.isSafeInteger(row?.meetingId) && row.meetingId > 0
    && row.meetingStatus === 'ENDED'
    && row.minuteStatus === 'COMPLETED'
    && row.minutesPublished === true
    && ROW_ROLES.includes(row.myRole)
}

// 응답 헤더에서 파일 이름을 읽지 못했을 때 쓰는 이름: 회의명_시작일.pdf. 파일 이름에 쓸 수 없는 글자는 _로 바꾼다.
export function fallbackPdfFilename(meeting) {
  const date = meeting?.startAt?.split('T')[0]
  const name = Array.from([meeting?.title, date].filter(Boolean).join('_'))
    .map((char) => (char.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(char) ? '_' : char))
    .join('')
    .trim()
  return `${name || '회의록'}.pdf`
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // 브라우저가 다운로드를 시작할 시간을 준 뒤 해제한다.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

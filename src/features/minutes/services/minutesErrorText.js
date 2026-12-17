const errorTexts = {
  INVALID_INPUT: { title: '잘못된 요청이에요', description: '주소를 다시 확인해 주세요.' },
  UNAUTHORIZED: { title: '로그인이 필요해요', description: '다시 로그인한 뒤 이용해 주세요.' },
  MEETING_ACCESS_DENIED: { title: '이 회의의 기록을 볼 수 없어요', description: '열람 권한이 없는 회의예요.' },
  MEETING_NOT_FOUND: { title: '회의를 찾을 수 없어요', description: '삭제되었거나 없는 회의예요.' },
}
const retryableText = { title: '회의 기록을 불러오지 못했어요', description: '잠시 후 다시 시도해 주세요.' }

// 401은 data.code(UNAUTHORIZED, TOKEN_EXPIRED, INVALID_TOKEN 등)와 관계없이 로그인 안내로 모으고,
// 그 밖의 안내는 data.code로 고른다. 알려진 안내에는 다시 시도 버튼을 두지 않는다.
export function getMinutesErrorText(error) {
  const known = error?.status === 401 ? errorTexts.UNAUTHORIZED : errorTexts[error?.code]
  return known ? { ...known, retryable: false } : { ...retryableText, retryable: true }
}

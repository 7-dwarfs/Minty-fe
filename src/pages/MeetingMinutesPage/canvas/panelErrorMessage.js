import { isEditConflict, isPublished } from './MinutesAutosaveController.js'
import { limitMessages } from './documentLimits.js'

export default function panelErrorMessage(error) {
  if (isPublished(error)) return '회의록이 배포되었습니다'
  if (isEditConflict(error)) return '다른 참여자가 먼저 저장했습니다. 안내에서 최신 내용을 확인해 주세요.'
  if (error?.code === 'MINUTES_COMMENT_DUPLICATED') return '이미 등록된 의견입니다.'
  if (error?.code === 'MINUTES_COMMENT_FORBIDDEN') return '이 의견을 삭제할 권한이 없습니다.'
  if (error?.code === 'MEETING_ACCESS_DENIED' || error?.status === 403) return '회의록을 수정할 권한이 없습니다.'
  if (error?.code === 'MINUTES_REVISION_NOT_FOUND') return '이 수정 기록을 찾을 수 없습니다. 히스토리를 다시 열어 주세요.'
  if (error?.status === 404) return '이 의견을 찾을 수 없습니다. 다른 참여자가 삭제했을 수 있습니다.'
  if (error?.code === 'MINUTES_SAVE_REQUIRED') return '편집 내용을 먼저 저장해 주세요. 저장 오류를 해결한 뒤 다시 시도할 수 있습니다.'
  if (error?.code === 'MINUTES_DOCUMENT_CHANGED') return '문서가 바뀌어 의견을 달 글을 다시 골라 주세요. 쓰던 의견 내용은 그대로 남아 있습니다.'
  if (error?.code === 'MINUTES_SELECTION_LOST') return '선택한 글이 변경되었습니다. 글을 다시 선택해 의견을 달아 주세요.'
  if (error?.code === 'MINUTES_CONTENT_TOO_LARGE') return limitMessages.size
  if (error?.code === 'INVALID_MINUTES_CONTENT') return '회의록 문서 형식이나 의견 표시를 확인해 주세요.'
  return '요청을 처리하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.'
}

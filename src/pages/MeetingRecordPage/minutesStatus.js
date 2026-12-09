// 회의록 요약 상태(minutes.status): PENDING 요약 대기, PROCESSING 요약 중, COMPLETED 요약·저장 완료, FAILED 실패
export function isMinutesInProgress(status) {
  return status === 'PENDING' || status === 'PROCESSING'
}

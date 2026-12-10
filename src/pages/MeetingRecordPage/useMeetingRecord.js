import { useCallback, useEffect, useState } from 'react'
import { getMeetingRecord } from '../../api/meetingRecordApi.js'
import { isMinutesInProgress } from './minutesStatus.js'

// AI 요약이 끝나기 전(대기·요약 중)에는 이 간격으로 다시 조회해 완료나 실패를 화면에 반영한다.
const SUMMARY_POLL_MS = 5000
const BLOCKING_STATUSES = [401, 403, 404]

export default function useMeetingRecord(meetingId) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    getMeetingRecord(meetingId, { signal: controller.signal }).then(
      (record) => {
        if (!controller.signal.aborted) {
          setResult({ meetingId, attempt, record, status: 'success', error: null })
        }
      },
      (error) => {
        if (!controller.signal.aborted) {
          setResult({ meetingId, attempt, record: null, status: 'error', error })
        }
      },
    )
    return () => controller.abort()
  }, [meetingId, attempt])

  // 경로 변경과 재시도 직후 이전 회의 기록이 잠깐 보이는 것도 막는다.
  const current = result?.meetingId === meetingId && result.attempt === attempt
    ? result
    : { record: null, status: 'loading', error: null }
  const summaryInProgress = current.status === 'success' && isMinutesInProgress(current.record.minutes?.status)

  useEffect(() => {
    if (!summaryInProgress) return undefined
    const controller = new AbortController()
    let pending = false
    const timer = setInterval(() => {
      if (pending || document.hidden) return
      pending = true
      getMeetingRecord(meetingId, { signal: controller.signal }).then(
        (record) => {
          if (!controller.signal.aborted) {
            setResult({ meetingId, attempt, record, status: 'success', error: null })
          }
        },
        // 일시적인 조회 실패는 보이던 화면을 그대로 두고, 인증·권한·존재 오류는 화면에 반영한다.
        (error) => {
          if (!controller.signal.aborted && BLOCKING_STATUSES.includes(error?.status)) {
            setResult({ meetingId, attempt, record: null, status: 'error', error })
          }
        },
      ).finally(() => {
        pending = false
      })
    }, SUMMARY_POLL_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [summaryInProgress, meetingId, attempt])

  return { record: current.record, status: current.status, error: current.error, reload }
}

import { useCallback, useEffect, useState } from 'react'
import { getMeetingRecord } from '../../api/meetingRecordApi.js'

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

  return { record: current.record, status: current.status, error: current.error, reload }
}

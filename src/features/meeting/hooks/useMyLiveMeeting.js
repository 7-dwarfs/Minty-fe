import { useEffect, useState } from 'react'
import { getSharedOverviewMeetings } from '../api/overviewApi.js'
import { findMyLiveMeeting } from '../services/overview.js'

// 헤더 「회의실 입장」에 쓸 내 진행 중 회의. 내 회의 탭 기본 순서의 첫 회의 한 건(size=1)만 묻는다(회의별 요청 없음).
// 고르는 조건은 findMyLiveMeeting(진행 중 + 내 역할)이다. 불러오지 못하면 null이다(헤더 버튼은 회색으로 누를 수 없음).
// 같은 조건(내 회의 첫 한 건)의 목록 탭 건수와 요청을 나눠 쓴다(retain: 끝난 결과를 건수가 가져갈 때까지 보관).
// refreshKey(화면 경로)가 바뀌면 다시 확인하고, 그동안은 직전 값을 쓴다.
export default function useMyLiveMeeting(refreshKey) {
  const [meeting, setMeeting] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getSharedOverviewMeetings({ tab: 'me', page: 0, size: 1 }, { signal: controller.signal, retain: true }).then(
      (pageData) => {
        if (!controller.signal.aborted) setMeeting(findMyLiveMeeting(pageData.content))
      },
      () => {
        if (!controller.signal.aborted) setMeeting(null)
      },
    )
    return () => controller.abort()
  }, [refreshKey])

  return meeting
}

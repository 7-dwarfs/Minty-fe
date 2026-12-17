import { useEffect, useState } from 'react'
import { getOverviewMeetings } from '../api/overviewApi.js'
import { findMyLiveMeeting } from '../services/overview.js'

// 헤더 「회의실 입장」에 쓸 내 진행 중 회의. 내 회의 탭 기본 순서의 첫 회의 한 건(size=1)만 묻는다(회의별 요청 없음).
// 고르는 조건은 findMyLiveMeeting(진행 중 + 내 역할)이다. 불러오지 못하면 null이다(헤더 버튼은 회색으로 누를 수 없음).
// 전체 회의 목록 화면(useMeetingOverview)은 이 요청과 따로 목록을 받는다(목록 쪽은 건수 전용 요청이 없다).
// refreshKey(화면 경로)가 바뀌면 다시 확인하고, 그동안은 직전 값을 쓴다.
export default function useMyLiveMeeting(refreshKey) {
  const [meeting, setMeeting] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getOverviewMeetings({ tab: 'me', page: 0, size: 1 }, { signal: controller.signal }).then(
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

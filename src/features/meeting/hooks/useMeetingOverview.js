import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAllOverviewMeetings } from '../api/overviewApi.js'
import { countTabs, filterMeetings, paginateMeetings, runOverviewLoad, sortMeetings } from '../services/overview.js'

// 전체 회의 목록 화면. 화면에 들어올 때 회사의 모든 회의를 한 번 받고(쪽 크기를 크게, 남는 쪽은 이어서),
// 받은 목록에서 지금 조건(탭·쪽(화면 번호, 1부터)·정렬·미참석·검색어)의 쪽과 세 탭의 건수를 useMemo로 계산한다.
// 조건을 바꿀 때는 요청이 없고 바로 바뀐다. reload는 받기에 실패했을 때 처음부터 다시 받는다.
// - 요청은 효과가 시작될 때마다 새로 만들고 정리할 때 취소한다(StrictMode의 시작 → 정리 → 시작이면 앞 요청은 취소).
// - 결과에는 요청 번호(attempt)를 붙여, 지금 요청의 결과가 아니면 쓰지 않고 불러오는 중으로 본다(다시 시도 직후 이전 오류가 남지 않음).
export default function useMeetingOverview({ tab, page, sort, absentOnly, keyword = '' }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(
    () => runOverviewLoad(getAllOverviewMeetings, (outcome) => setResult({ attempt, ...outcome })),
    [attempt],
  )

  const current = result?.attempt === attempt ? result : null
  const meetings = current?.status === 'success' ? current.meetings : null
  // 정렬 객체는 렌더마다 새로 만들어지므로 값(열·방향)으로 비교한다.
  const sortBy = sort?.sortBy ?? null
  const direction = sort?.direction ?? null

  const counts = useMemo(
    () => (meetings ? countTabs(meetings, { absentOnly, keyword }) : {}),
    [meetings, absentOnly, keyword],
  )
  const sorted = useMemo(
    () => (meetings ? sortMeetings(filterMeetings(meetings, { tab, absentOnly, keyword }), sortBy ? { sortBy, direction } : null) : null),
    [meetings, tab, absentOnly, keyword, sortBy, direction],
  )
  const pageData = useMemo(() => (sorted ? paginateMeetings(sorted, page) : null), [sorted, page])

  return { status: current?.status ?? 'loading', pageData, counts, error: current?.error ?? null, reload }
}

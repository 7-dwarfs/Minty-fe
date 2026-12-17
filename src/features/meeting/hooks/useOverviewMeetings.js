import { useCallback, useEffect, useState } from 'react'
import { getOverviewMeetings } from '../api/overviewApi.js'
import { PAGE_SIZE, pickCurrentResult } from '../services/overview.js'

// 목록 조건(탭·쪽(화면 번호, 1부터)·정렬·미참석·검색어)의 회의 목록을 불러온다. reload는 같은 조건을 다시 요청한다.
export default function useOverviewMeetings({ tab, page, sort, absentOnly, keyword = '' }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const sortBy = sort?.sortBy ?? null
  const direction = sort?.direction ?? null
  const key = JSON.stringify([tab, page, sortBy, direction, absentOnly, keyword, attempt])

  // 조건이 바뀔 때마다 요청 세대를 올린다(렌더 중 상태 조정). A→B→A로 돌아와도 예전 A 결과를 새 A의 결과로 쓰지 않는다.
  const [generation, setGeneration] = useState({ key, number: 0 })
  if (generation.key !== key) setGeneration({ key, number: generation.number + 1 })
  const requestNumber = generation.key === key ? generation.number : generation.number + 1

  useEffect(() => {
    const controller = new AbortController()
    const query = {
      tab,
      page: page - 1,
      size: PAGE_SIZE,
      sort: sortBy ? { sortBy, direction } : null,
      absentOnly,
      keyword,
    }
    getOverviewMeetings(query, { signal: controller.signal }).then(
      (pageData) => {
        if (!controller.signal.aborted) setResult({ key, generation: requestNumber, status: 'success', pageData, error: null })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ key, generation: requestNumber, status: 'error', pageData: null, error })
      },
    )
    return () => controller.abort()
  }, [key, requestNumber, tab, page, sortBy, direction, absentOnly, keyword])

  // 조건을 바꾸거나 다시 시도한 직후에는 불러오는 중이다.
  const current = pickCurrentResult(result, key, requestNumber)
  // 불러오는 동안 직전에 받은 목록(stalePageData)을 남겨 표 머리·정렬 목록·쪽 번호가 사라지지 않게 한다.
  // 키보드로 정렬·쪽을 고른 뒤에도 포커스가 그 버튼에 남는다.
  const stalePageData = current.status === 'loading' && result?.status === 'success' ? result.pageData : null
  return { status: current.status, pageData: current.pageData, stalePageData, error: current.error, reload, attempt }
}

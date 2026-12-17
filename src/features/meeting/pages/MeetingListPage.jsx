import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import Button from '@/shared/components/Button'
import Card from '@/shared/components/Card'
import Checkbox from '@/shared/components/Checkbox'
import EmptyState from '@/shared/components/EmptyState'
import FilterChip from '@/shared/components/FilterChip'
import PageHeader from '@/shared/components/PageHeader'
import Pagination from '@/shared/components/Pagination'
import SearchField from '@/shared/components/SearchField'
import { meetingDetailPath, meetingMinutesPath, meetingRoomPath } from '@/routes.js'
import MeetingList from '../components/MeetingList.jsx'
import useOverviewCounts from '../hooks/useOverviewCounts.js'
import useOverviewMeetings from '../hooks/useOverviewMeetings.js'
import { OVERVIEW_TABS, parseAbsentOnly, parseKeyword, parsePage, parseSort, parseTab, toListSearch } from '../services/overview.js'
import styles from './MeetingListPage.module.css'

// 401(토큰 만료·잘못된 토큰)은 공통 apiClient가 로그아웃시키므로, 여기서는 그 밖의 오류 문구를 고른다.
function getErrorText(error) {
  if (error?.status === 401) {
    return { title: '로그인이 필요해요', description: '다시 로그인한 뒤 이용해 주세요.', retryable: false }
  }
  if (!error?.status) {
    return { title: '서버에 연결하지 못했어요', description: '네트워크 상태를 확인한 뒤 다시 시도해 주세요.', retryable: true }
  }
  return { title: '회의 목록을 불러오지 못했어요', description: '잠시 후 다시 시도해 주세요.', retryable: true }
}

// 회의 검색칸(DESIGN.md search, 목록은 MD). 돋보기·Enter로만 검색하고(글자마다 요청하지 않음), 검색어가 있으면 「검색 초기화」를 둔다.
// 주소의 검색어가 바뀌면(뒤로 가기 등) 쓰는 쪽이 key로 다시 그려 입력값을 맞춘다.
function MeetingSearch({ keyword, onSearch }) {
  const [draft, setDraft] = useState(keyword)
  return (
    <div className={styles.search}>
      <SearchField
        label="회의 검색"
        placeholder="회의명 또는 참여자 검색"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onSearch={(value) => onSearch(parseKeyword(value))}
      />
      {keyword && (
        <Button variant="ghost" icon="close" onClick={() => onSearch('')}>검색 초기화</Button>
      )}
    </div>
  )
}

export default function MeetingListPage() {
  // 목록 조건(탭·쪽·정렬·미참석·검색어)을 주소에 둔다. 회의록을 보고 뒤로 가거나 새로고침해도 같은 조건이 열린다.
  // 조건을 바꿀 때마다 기록이 남아 뒤로 가기로 이전 조건이 돌아온다. 정렬·미참석·탭·검색어를 바꾸면 1쪽부터 본다.
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const page = parsePage(searchParams.get('page'))
  const sort = parseSort(searchParams.get('sortBy'), searchParams.get('direction'))
  const absentOnly = parseAbsentOnly(searchParams.get('absentOnly'), tab)
  const keyword = parseKeyword(searchParams.get('keyword'))
  const listQuery = { tab, page, sort, absentOnly, keyword }
  const showList = (changes) => setSearchParams(toListSearch({ ...listQuery, page: 1, ...changes }))
  const { status, pageData, stalePageData, error, reload, attempt } = useOverviewMeetings(listQuery)
  // 지금 탭은 받은 목록의 합계를, 다른 탭은 목록이 성공한 뒤 따로 센 수를 쓴다.
  const counts = useOverviewCounts({ tab, absentOnly, keyword, key: attempt, ready: status === 'success' })
  const countOf = (value) => (value === tab && status === 'success' ? pageData.totalElements : counts[value])
  const navigate = useNavigate()
  const tabInfo = OVERVIEW_TABS.find((option) => option.value === tab)
  // 새 목록을 받기 전에는 직전 목록을 그대로 보인다(불러오는 중 안내와 함께).
  const shownData = pageData ?? stalePageData
  const totalPages = shownData?.totalPages ?? 0
  const meetings = shownData?.content ?? []
  const lastPage = Math.max(totalPages, 1)
  const outOfRange = status === 'success' && page > lastPage

  // 주소의 페이지가 마지막 페이지보다 크면 마지막 페이지로 바꾼다.
  const sortKey = sort ? `${sort.sortBy}:${sort.direction}` : ''
  useEffect(() => {
    if (!outOfRange) return
    const [sortBy, direction] = sortKey.split(':')
    const currentSort = sortKey ? { sortBy, direction } : null
    setSearchParams(toListSearch({ tab, page: lastPage, sort: currentSort, absentOnly, keyword }), { replace: true })
  }, [outOfRange, lastPage, tab, sortKey, absentOnly, keyword, setSearchParams])

  const errorText = status === 'error' ? getErrorText(error) : null

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <PageHeader title="전체 회의 목록" description="전체 회의, 부서 회의, 내 회의를 나눠서 확인해요." />
      </div>
      <div className={styles.body}>
        <Card>
          <div className={styles.cardHeader}>
            <div className={styles.cardHeading}>
              <h2 className={styles.cardTitle}>전체 회의 기록</h2>
              <p className={styles.cardDescription}>{tabInfo.description}</p>
            </div>
            <MeetingSearch key={keyword} keyword={keyword} onSearch={(next) => showList({ keyword: next })} />
          </div>
          <div className={styles.tabs} role="group" aria-label="회의 목록 범위">
            {OVERVIEW_TABS.map((option) => (
              <FilterChip
                key={option.value}
                selected={option.value === tab}
                onClick={() => showList({ tab: option.value })}
              >
                {Number.isInteger(countOf(option.value)) ? `${option.label} (${countOf(option.value)})` : option.label}
              </FilterChip>
            ))}
          </div>
          {/* 미참석 회의: 내가 주최자도 수락한 참여자도 아닌 회의(내 역할 없음)만 본다. 출석 여부·종료 여부와 관계없다. */}
          <div className={styles.filters}>
            {tab === 'me' && <p className={styles.filterNote}>내 회의에는 미참석 회의가 없어요</p>}
            <Checkbox
              label="미참석 회의"
              checked={absentOnly}
              disabled={tab === 'me'}
              onChange={(event) => showList({ absentOnly: event.target.checked })}
            />
          </div>
          <div className={styles.content} aria-busy={status === 'loading'}>
            {status === 'loading' && <p className={styles.loading} role="status">회의 목록을 불러오고 있어요</p>}
            {status === 'error' && (
              <div role="alert">
                <EmptyState
                  title={errorText.title}
                  description={errorText.description}
                  action={errorText.retryable && (
                    <Button variant="secondary" icon="refresh" onClick={reload}>다시 시도</Button>
                  )}
                />
              </div>
            )}
            {status === 'success' && !outOfRange && meetings.length === 0 && (keyword ? (
              <EmptyState
                title={`「${keyword}」 검색 결과가 없어요`}
                description={absentOnly
                  ? '회의명이나 주최자·참여자 이름을 확인하거나, 「미참석 회의」를 해제해 보세요.'
                  : '회의명이나 주최자·참여자 이름을 다시 확인해 주세요.'}
                action={<Button variant="secondary" onClick={() => showList({ keyword: '' })}>검색 초기화</Button>}
              />
            ) : absentOnly ? (
              <EmptyState
                title="미참석 회의가 없어요"
                description="「미참석 회의」를 해제하면 이 탭의 모든 회의를 볼 수 있어요."
                action={<Button variant="secondary" onClick={() => showList({ absentOnly: false })}>미참석 회의 해제</Button>}
              />
            ) : (
              <EmptyState
                title={tabInfo.emptyTitle}
                description="새 회의를 예약하면 진행 중 · 예정 · 지나간 회의를 이곳에서 한눈에 볼 수 있어요."
                action={<Button icon="add" onClick={() => navigate('/meetings/new')}>새 회의 예약</Button>}
              />
            ))}
            {(status === 'success' || status === 'loading') && meetings.length > 0 && (
              <MeetingList
                meetings={meetings}
                sort={sort}
                onSortChange={(nextSort) => showList({ sort: nextSort })}
                onOpenMinutes={(meeting) => navigate(meetingMinutesPath(meeting.meetingId))}
                onOpenDetail={(meeting) => navigate(meetingDetailPath(meeting.meetingId))}
                onEnterRoom={(meeting) => navigate(meetingRoomPath(meeting.meetingId))}
              />
            )}
          </div>
          {((status === 'success' && !outOfRange) || status === 'loading') && totalPages > 1 && (
            <div className={styles.pagination}>
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={(nextPage) => setSearchParams(toListSearch({ ...listQuery, page: nextPage }))}
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

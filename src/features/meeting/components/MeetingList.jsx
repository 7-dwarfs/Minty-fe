import AiSummaryStatusBadge from '@/shared/components/AiSummaryStatusBadge'
import Button from '@/shared/components/Button'
import MeetingRow, { MeetingRowHeader } from '@/shared/components/MeetingRow'
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge'
import RoleBadge from '@/shared/components/RoleBadge'
import Select from '@/shared/components/Select'
import {
  DEFAULT_SORT_LABEL,
  EMPTY_TEXT,
  SORT_COLUMNS,
  SORT_DIRECTIONS,
  formatPlace,
  formatStartAt,
  getStatusBadge,
  toRoleBadge,
} from '../services/overview.js'
import { useMeetingRowExportPdf } from '@/features/minutes/hooks/useExportPdf.js'
import SortMenu from './SortMenu.jsx'
import styles from './MeetingList.module.css'

function StatusBadge({ meeting, size }) {
  const badge = getStatusBadge(meeting)
  if (!badge) return null
  return badge.kind === 'meeting'
    ? <MeetingStatusBadge status={badge.status} size={size} />
    : <AiSummaryStatusBadge status={badge.status} size={size} />
}

// 작업 칸: 예정 회의는 「일정 보기」(회의 상세), 진행 중 회의는 「회의실 입장」(기존 경로로 바로 이동, 열람 화면 #19와 같음).
// 끝난 회의 중 AI 요약이 완료된 회의는 「PDF 내보내기」를 둔다(Figma). 열람 화면의 「PDF로 내보내기」와 같은 내려받기를 쓰고,
// 행이 canExportMeetingRowPdf를 만족할 때만 켠다(내 역할이 있고 회의록이 배포된 회의, minutesPublished === true).
// 켜지지 않으면 같은 자리에 비활성 버튼을 두고 사유를 title과 화면 읽기 글자로 알린다.
// 두 버튼 모두 내 역할이 있는(주최자·수락한 참여자) 회의에서만 누를 수 있다. 역할이 없는 회의(전체·부서 탭의 남의 회의)는
// 같은 자리에 회색 비활성 버튼만 두고 이동 이벤트를 걸지 않는다(오너 결정 2026-12-16). 비활성 버튼은 누를 수도, 키보드로 갈 수도 없다.
// 표에서는 버튼이 작업 칸 너비를 채운다(오너 기준 화면).
const ACTIONS = {
  SCHEDULED: { label: '일정 보기', variant: 'secondary', handler: 'onOpenDetail' },
  IN_PROGRESS: { label: '회의실 입장', variant: 'live', handler: 'onEnterRoom' },
}

const PDF_NOT_PUBLISHED_NOTE = '회의록이 아직 배포되지 않았어요'
const PDF_NO_ROLE_NOTE = '역할이 없는 회의는 내보낼 수 없어요'
const PDF_BUSY_NOTE = '내보내는 중'

// 행마다 내려받기 상태가 따로 있어야 하므로 행 하나가 컴포넌트 하나다(훅은 행마다 부른다).
// 요청 중에는 꺼 두고, 실패하면 버튼 아래에 문구를 보인다. 다음 클릭 때 문구를 지운다.
function PdfExportAction({ meeting, fullWidth }) {
  const { enabled, downloading, error, exportPdf } = useMeetingRowExportPdf(meeting)
  const note = enabled ? null : (toRoleBadge(meeting.myRole) ? PDF_NOT_PUBLISHED_NOTE : PDF_NO_ROLE_NOTE)
  const srNote = downloading ? PDF_BUSY_NOTE : note

  return (
    <span className={styles.pdfAction} title={note ?? undefined} aria-busy={downloading || undefined}>
      <Button size="sm" variant="secondary" icon="picture_as_pdf" fullWidth={fullWidth} disabled={!enabled || downloading} onClick={exportPdf}>
        PDF 내보내기{srNote && <span className={styles.srOnly}> ({srNote})</span>}
      </Button>
      {error && <span className={styles.pdfError} role="alert">{error}</span>}
    </span>
  )
}

function MeetingAction({ meeting, fullWidth = false, ...handlers }) {
  if (meeting.meetingStatus === 'ENDED' && meeting.minuteStatus === 'COMPLETED') return <PdfExportAction meeting={meeting} fullWidth={fullWidth} />
  const action = ACTIONS[meeting.meetingStatus]
  if (!action) return null
  if (!toRoleBadge(meeting.myRole)) {
    return <Button size="sm" variant={action.variant} fullWidth={fullWidth} disabled>{action.label}</Button>
  }
  const open = handlers[action.handler]
  return <Button size="sm" variant={action.variant} fullWidth={fullWidth} onClick={() => open(meeting)}>{action.label}</Button>
}

// 카드 배치의 내 역할. 머리 행이 없으므로 「내 역할」을 앞에 쓴다. 역할이 없으면 표와 같이 「—」다.
function CardRole({ role }) {
  return (
    <span className={styles.cardRole}>
      <span>내 역할</span>
      {role ? <RoleBadge role={role} /> : <span>{EMPTY_TEXT}</span>}
    </span>
  )
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' }

// 카드 배치의 정렬 고르기(표 머리 메뉴와 같은 정렬). 값은 'default' 또는 'sortBy:direction'이다.
const CARD_SORT_OPTIONS = [
  { value: 'default', label: DEFAULT_SORT_LABEL },
  ...SORT_COLUMNS.flatMap((column) => SORT_DIRECTIONS.map((direction) => ({
    value: `${column.sortBy}:${direction.value}`,
    label: `${column.label} ${direction.label}`,
  }))),
]

function toCardSortValue(sort) {
  return sort ? `${sort.sortBy}:${sort.direction}` : 'default'
}

function fromCardSortValue(value) {
  if (value === 'default') return null
  const [sortBy, direction] = value.split(':')
  return { sortBy, direction }
}

// 회의 목록 표 틀과 카드 배치(DESIGN.md table-meeting-list). 콘텐츠 너비 900 이상은 표, 미만은 카드다.
// 회의명은 회의록 링크다. 열람 가능 여부는 열람 화면이 서버 응답으로 알린다.
// 내 역할은 서버 myRole로만 정한다. 받은 목록을 그대로 그리고 화면에서 거르지 않는다.
// sort: 지금 정렬({ sortBy, direction }) 또는 null(기본 순서). onSortChange(sort | null)
export default function MeetingList({ meetings, sort, onSortChange, onOpenMinutes, onOpenDetail, onEnterRoom }) {
  const actionProps = { onOpenDetail, onEnterRoom }
  const filters = {}
  const sorts = {}
  for (const column of SORT_COLUMNS) {
    const direction = sort?.sortBy === column.sortBy ? sort.direction : null
    filters[column.label] = (
      <SortMenu
        column={column.label}
        direction={direction}
        onChange={(next) => onSortChange(next ? { sortBy: column.sortBy, direction: next } : null)}
      />
    )
    if (direction) sorts[column.label] = ARIA_SORT[direction]
  }

  return (
    <div className={styles.container}>
      <div className={styles.tableView}>
        <div className={styles.table} role="table" aria-label="회의 목록">
          <MeetingRowHeader filters={filters} sorts={sorts} />
          {meetings.map((meeting) => (
            <MeetingRow
              key={meeting.meetingId}
              title={meeting.title}
              onTitleClick={() => onOpenMinutes(meeting)}
              role={toRoleBadge(meeting.myRole)}
              location={formatPlace(meeting)}
              datetime={formatStartAt(meeting.startAt)}
              status={<StatusBadge meeting={meeting} size="table" />}
              action={<MeetingAction meeting={meeting} fullWidth {...actionProps} />}
            />
          ))}
        </div>
      </div>
      <div className={styles.cardSort}>
        <Select
          label="회의 목록 정렬"
          icon="sort"
          options={CARD_SORT_OPTIONS}
          value={toCardSortValue(sort)}
          onChange={(event) => onSortChange(fromCardSortValue(event.target.value))}
        />
      </div>
      <ul className={styles.cardView} aria-label="회의 목록">
        {meetings.map((meeting) => (
          <li key={meeting.meetingId} className={styles.card}>
            <button type="button" className={styles.cardTitle} onClick={() => onOpenMinutes(meeting)}>
              {meeting.title}
            </button>
            <p className={styles.cardMeta}>
              <span>{formatStartAt(meeting.startAt)}</span>
              <span>{formatPlace(meeting)}</span>
              <CardRole role={toRoleBadge(meeting.myRole)} />
            </p>
            <div className={styles.cardFooter}>
              <StatusBadge meeting={meeting} size="auto" />
              <MeetingAction meeting={meeting} {...actionProps} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

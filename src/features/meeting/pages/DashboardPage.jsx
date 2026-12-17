import { useState } from 'react';
import InvitationStatusBadge from '@/shared/components/InvitationStatusBadge';
import { useNavigate } from 'react-router';
import AiSummaryStatusBadge from '@/shared/components/AiSummaryStatusBadge';
import Button from '@/shared/components/Button';
import CalendarDay from '@/shared/components/CalendarDay';
import { EventDot } from '@/shared/components/CalendarEvent';
import Card from '@/shared/components/Card';
import EmptyState from '@/shared/components/EmptyState';
import FilterChip from '@/shared/components/FilterChip';
import IconButton from '@/shared/components/IconButton';
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge';
import MinutesStatusBadge from '@/shared/components/MinutesStatusBadge';
import PageHeader from '@/shared/components/PageHeader';
import SearchField from '@/shared/components/SearchField';
import {
  WEEKDAY_LABELS,
  addMonths,
  buildMonthWeeks,
  formatMonthTitle,
  getVisibleRange,
  toDateKey,
} from '@/features/schedule/utils/calendar.js';
import broadcastIcon from '@/shared/assets/broadcast.svg';
import clockCountdownIcon from '@/shared/assets/clock-countdown.svg';
import filePdfIcon from '@/shared/assets/file-pdf.svg';
import notePencilIcon from '@/shared/assets/note-pencil.svg';
import useCalendarMeetings from '../hooks/useCalendarMeetings.js';
import useDashboardCards from '../hooks/useDashboardCards.js';
import {
  agendaTitleOf,
  dayLabelOf,
  groupMeetingsByDate,
  headerDateOf,
  monthOfKey,
  toAgendaItem,
} from '../utils/dashboardCalendar.js';
import { countByTab, DASHBOARD_TABS, selectDashboardCards, toDashboardCardView } from '../utils/dashboardCard.js';
import styles from './DashboardPage.module.css';

const FOOTER_ICONS = {
  broadcast: broadcastIcon,
  'clock-countdown': clockCountdownIcon,
  'file-pdf': filePdfIcon,
  'note-pencil': notePencilIcon,
};

// 회의 카드는 GET /api/overview/dashboard/card 응답으로 그린다(F-003-005, #53).
// 필터는 받은 카드의 meetingStatus로 프론트에서 나눈다.
// 처음에는 진행 중·예정됨·배포됨·수정됨의 가장 최근 회의 한 건씩(최대 4건)만 보이고, '회의 전체 보기'로 모두 펼친다.
// 펼친 순서는 진행 중 → 예정 → 종료이고, 각 묶음 안에서는 최근 순(시작 시각이 늦은 순)이다.
const EMPTY_TEXT = {
  ALL: { title: '참여하는 회의가 없습니다', description: '수락한 회의가 생기면 여기에 표시됩니다.' },
  IN_PROGRESS: { title: '진행 중인 회의가 없습니다' },
  SCHEDULED: { title: '예정된 회의가 없습니다' },
  ENDED: { title: '종료된 회의가 없습니다' },
};

function errorTextOf(error) {
  if (error?.status === 401) {
    return { title: '로그인이 필요합니다', description: '로그인 상태를 확인한 뒤 다시 시도해 주세요.' };
  }
  if (error?.isNetworkError) {
    return { title: '서버에 연결하지 못했습니다', description: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.' };
  }
  return { title: '회의를 불러오지 못했습니다', description: '잠시 뒤 다시 시도해 주세요.' };
}

// 일정 목록 자리의 안내 글: 카드 조회 중·실패이거나, 고른 날짜에 일정이 없을 때
const AGENDA_NOTICE = {
  loading: '일정을 불러오는 중입니다.',
  error: '일정을 불러오지 못했습니다.',
  empty: '일정이 없습니다.',
};

function AgendaItem({ item }) {
  const navigate = useNavigate();
  const content = (
    <>
      <EventDot color={item.dotColor} />
      <div className={styles.agendaContent}>
        <span className={[styles.agendaItemTitle, item.titleBold && styles.agendaItemTitleBold].join(' ')}>{item.title}</span>
        <span className={styles.agendaItemTime}>{item.time}</span>
      </div>
      <InvitationStatusBadge inviteStatus={item.inviteStatus} />
    </>
  );
  // 누르면 카드 버튼과 같은 화면(회의실·일정 상세·회의록)으로 이동한다
  if (!item.action) return <div className={styles.agendaItem}>{content}</div>;
  return (
    <button
      type="button"
      className={[styles.agendaItem, styles.agendaItemButton].join(' ')}
      aria-label={`${item.title}, ${item.time}, ${item.inviteStatus === 'PENDING' ? '수락 대기, ' : ''}${item.action.label}`}
      onClick={() => navigate(item.action.to)}
    >
      {content}
    </button>
  );
}

// 미니 달력: 캘린더 기능(F-002-002)의 일정 조회 함수로 보이는 기간의 일정을 받아 일정 점과 날짜별 목록을 그린다.
// 날짜 칸은 공통 CalendarDay(홈 모양은 글자만 그림)를 고치지 않고 이 화면에서 감싸 누를 수 있게 한다.
function MiniCalendar({ todayKey }) {
  const [visibleMonth, setVisibleMonth] = useState(() => monthOfKey(todayKey));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const weeks = buildMonthWeeks(visibleMonth);
  const { from, to } = getVisibleRange(weeks);
  const { meetings, status } = useCalendarMeetings(from, to);
  const meetingsByDate = groupMeetingsByDate(meetings);
  const agenda = (meetingsByDate.get(selectedKey) ?? []).map(toAgendaItem);
  let notice = null;
  if (status === 'loading') notice = AGENDA_NOTICE.loading;
  else if (status === 'error') notice = AGENDA_NOTICE.error;
  else if (agenda.length === 0) notice = AGENDA_NOTICE.empty;

  function goToday() {
    setVisibleMonth(monthOfKey(todayKey));
    setSelectedKey(todayKey);
  }

  // 이전·다음 달로 넘기면 그 달의 1일(오늘이 있는 달이면 오늘)을 고른다. 목록이 보이는 달의 일정을 따르게 한다.
  function moveMonth(amount) {
    const next = addMonths(visibleMonth, amount);
    const todayMonth = monthOfKey(todayKey);
    const isTodayMonth = next.year === todayMonth.year && next.month === todayMonth.month;
    setVisibleMonth(next);
    setSelectedKey(isTodayMonth ? todayKey : toDateKey(new Date(next.year, next.month, 1)));
  }

  // 앞뒤 달 날짜를 누르면 그 달로 넘어간다
  function selectDay(day) {
    setSelectedKey(day.key);
    if (!day.isCurrentMonth) setVisibleMonth(monthOfKey(day.key));
  }

  function handleDayKeyDown(event, day) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    selectDay(day);
  }

  return (
    <div className={styles.calendarWrap} data-dashboard-calendar>
      <Card padding="md" noShadow>
        <div className={styles.calendarCard}>
          <div className={styles.calendarToolbar}>
            <Button variant="secondary" size="md" onClick={goToday}>
              오늘
            </Button>
            <div className={styles.calendarNav}>
              <IconButton
                icon="chevron_left"
                label="이전 달"
                size="md"
                variant="ghost"
                onClick={() => moveMonth(-1)}
              />
              <IconButton
                icon="chevron_right"
                label="다음 달"
                size="md"
                variant="ghost"
                onClick={() => moveMonth(1)}
              />
            </div>
            <h2 className={styles.calendarMonth} aria-live="polite">{formatMonthTitle(visibleMonth)}</h2>
            <div className={styles.calendarSpacer} aria-hidden="true" />
          </div>

          <div className={styles.weekdayHeader}>
            {WEEKDAY_LABELS.map((label, index) => (
              <div key={label} className={[styles.weekdayCell, index === 0 && styles.weekdaySunday].filter(Boolean).join(' ')}>
                {label}
              </div>
            ))}
          </div>

          <div className={styles.calendarWeeks}>
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className={styles.weekRow}>
                {week.map((day) => {
                  const count = meetingsByDate.get(day.key)?.length ?? 0;
                  const selected = day.key === selectedKey;
                  return (
                    <div
                      key={day.key}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      aria-label={dayLabelOf(day.key, count)}
                      className={[styles.dayButton, selected && styles.daySelected].filter(Boolean).join(' ')}
                      onClick={() => selectDay(day)}
                      onKeyDown={(event) => handleDayKeyDown(event, day)}
                    >
                      <CalendarDay
                        day={day.date.getDate()}
                        variant="mini"
                        dashboard
                        today={day.key === todayKey}
                        sunday={day.isSunday}
                        outside={!day.isCurrentMonth}
                        eventDot={count > 0}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className={styles.agendaSection} data-dashboard-agenda>
            <h3 className={styles.agendaTitle}>{agendaTitleOf(selectedKey)}</h3>
            <div className={styles.agendaList} aria-live="polite">
              {notice ? (
                <p className={styles.agendaNotice}>{notice}</p>
              ) : (
                agenda.map((item) => <AgendaItem key={item.key} item={item} />)
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// 버튼은 meetingId로 화면 이동만 한다. 이동한 화면의 API는 그 화면이 부른다.
function CardFooter({ card }) {
  const navigate = useNavigate();
  return (
    <div className={styles.cardFooter}>
      <div className={styles.footerText}>
        {card.footerIcon && <img src={FOOTER_ICONS[card.footerIcon]} alt="" className={styles.footerIcon} />}
        {card.footerText && <span>{card.footerText}</span>}
      </div>
      {card.action && (
        <div className={styles.cardButtonBox}>
          <Button variant={card.action.variant} size="md" fullWidth onClick={() => navigate(card.action.to)}>
            {card.action.label}
          </Button>
        </div>
      )}
    </div>
  );
}

function MeetingCard({ card }) {
  return (
    <div className={styles.cardWrap} data-dashboard-card={card.key}>
      <Card padding="md" strongBorder={card.strongBorder} noShadow>
        <div className={styles.cardInner}>
          <div className={styles.cardBody}>
            <div className={styles.cardHeader}>
              <MeetingStatusBadge status={card.status} appearance="home" />
              <span className={styles.cardTime}>{card.time}</span>
            </div>
            <h3 className={styles.cardTitle}>{card.title}</h3>
            <div className={styles.cardMeta}>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>장소</span>
                <span className={styles.metaValue}>{card.location}</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>참여자</span>
                <span className={styles.metaValue}>{card.attendees}</span>
              </div>
            </div>
          </div>
          <CardFooter card={card} />
        </div>
      </Card>
    </div>
  );
}

function MinutesCard({ card }) {
  return (
    <div className={styles.cardWrap} data-dashboard-card={card.key}>
      <Card padding="md" noShadow>
        <div className={styles.cardInner}>
          <div className={styles.cardBody}>
            <div className={styles.cardHeader}>
              {card.badge?.kind === 'minutes' && <MinutesStatusBadge status={card.badge.status} showPdf={card.showPdf} />}
              {card.badge?.kind === 'summary' && <AiSummaryStatusBadge status={card.badge.status} />}
              {/* 회의록·AI 요약 상태가 없는 종료 카드만 종료됨(회색)으로 배지 자리를 채운다 */}
              {!card.badge && <MeetingStatusBadge status="ended" appearance="home" />}
              <span className={styles.cardTime}>{card.date}</span>
            </div>
            <h3 className={styles.cardTitle}>{card.title}</h3>
            <p className={styles.cardSummary}>{card.summary}</p>
          </div>
          <CardFooter card={card} />
        </div>
      </Card>
    </div>
  );
}

// 검색(F-003-005, #52): 받아 온 카드에서 검색어가 회의명·참여자 이름·장소 중 하나에 들어 있는 카드만 남긴다.
// 대소문자와 앞뒤 공백은 따지지 않고, 검색어가 비어 있으면 카드 전부를 보여 준다.
function normalizeKeyword(keyword) {
  return keyword.trim().toLowerCase();
}

function includesKeyword(value, keyword) {
  return typeof value === 'string' && value.toLowerCase().includes(keyword);
}

function searchCards(cards, keyword) {
  const normalized = normalizeKeyword(keyword);
  if (normalized === '') return cards;
  return cards.filter(
    (card) =>
      includesKeyword(card.title, normalized) ||
      includesKeyword(card.place, normalized) ||
      (Array.isArray(card.participants) && card.participants.some((name) => includesKeyword(name, normalized))),
  );
}

// 검색 결과가 없을 때
const SEARCH_EMPTY_TEXT = { title: '검색 결과가 없습니다', description: '회의명, 참여자, 장소로 다시 검색해 보세요.' };

function DashboardCards({ cards, status, error, reload, tab, expanded, searching }) {
  if (status === 'loading') {
    return (
      <div className={styles.cardsState} role="status">
        <EmptyState title="회의를 불러오는 중입니다." />
      </div>
    );
  }
  if (status === 'error') {
    const text = errorTextOf(error);
    return (
      <div className={styles.cardsState} role="alert">
        <EmptyState
          title={text.title}
          description={text.description}
          action={<Button variant="secondary" size="md" onClick={reload}>다시 시도</Button>}
        />
      </div>
    );
  }
  const views = selectDashboardCards(cards, tab, expanded).visible.map(toDashboardCardView).filter(Boolean);
  if (views.length === 0) {
    const text = searching ? SEARCH_EMPTY_TEXT : (EMPTY_TEXT[tab] ?? EMPTY_TEXT.ALL);
    return (
      <div className={styles.cardsState}>
        <EmptyState title={text.title} description={text.description} />
      </div>
    );
  }
  return (
    <div className={styles.cardsGrid}>
      {views.map((card) =>
        card.type === 'meeting' ? <MeetingCard key={card.key} card={card} /> : <MinutesCard key={card.key} card={card} />,
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { cards: allCards, status, error, reload } = useDashboardCards();
  // 검색어를 입력하는 대로 받아 온 카드에서 회의명·참여자·장소로 거른다. 탭·건수·카드는 검색 결과로 보여 준다.
  // 검색 중에는 맞는 카드를 모두 보여 주고 '회의 전체 보기'는 숨긴다.
  const [keyword, setKeyword] = useState('');
  const searching = normalizeKeyword(keyword) !== '';
  const cards = searchCards(allCards, keyword);
  const [tab, setTab] = useState('ALL');
  // 처음에는 카드 일부만 보이고, '회의 전체 보기'를 누르면 그 탭의 카드를 모두 펼친다. 탭을 바꾸면 다시 접는다.
  const [expanded, setExpanded] = useState(false);
  const counts = countByTab(cards);
  const { hasMore } = selectDashboardCards(cards, tab, expanded);
  const todayKey = toDateKey(new Date());
  // 제목 줄의 오늘 회의 건수도 달력과 같은 캘린더 일정으로 센다
  const today = useCalendarMeetings(todayKey, todayKey);
  const todayCount = today.status === 'success' ? (groupMeetingsByDate(today.meetings).get(todayKey)?.length ?? 0) : null;

  function selectTab(key) {
    setTab(key);
    setExpanded(false);
  }

  return (
    <div className={styles.page} data-dashboard-page>
      <PageHeader
        inline
        title="회의 일정 및 목록"
        description={
          todayCount === null
            ? headerDateOf(todayKey)
            : `${headerDateOf(todayKey)} · 오늘 예정된 회의 ${todayCount}건`
        }
      />

      <div className={styles.content}>
        <div className={styles.leftColumn}>
          <MiniCalendar todayKey={todayKey} />
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.toolbar}>
            <div className={styles.filters}>
              {DASHBOARD_TABS.map(({ key, label }) => (
                <FilterChip key={key} variant="tab" selected={tab === key} onClick={() => selectTab(key)}>
                  {status === 'success' ? `${label} (${counts[key]})` : label}
                </FilterChip>
              ))}
            </div>
            <div className={styles.searchWrapper}>
              <SearchField
                label="회의 검색"
                placeholder="회의명, 참여자, 장소 검색"
                size="md"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onClear={() => setKeyword('')}
              />
            </div>
          </div>

          <DashboardCards
            cards={cards}
            status={status}
            error={error}
            reload={reload}
            tab={tab}
            expanded={expanded || searching}
            searching={searching}
          />

          {status === 'success' && hasMore && !searching && (
            <div className={styles.allMeetingsRow}>
              <Button
                variant="secondary"
                size="md"
                trailingIcon={expanded ? 'expand_less' : 'chevron_right'}
                onClick={() => setExpanded((value) => !value)}
              >
                {expanded ? '접기' : '회의 전체 보기'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

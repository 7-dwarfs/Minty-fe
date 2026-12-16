import { meetingDetailPath, meetingMinutesPath, meetingRoomPath } from '@/routes.js';

// 탭 순서와 이름. key는 meetingStatus 값이고, ALL은 전체다.
export const DASHBOARD_TABS = [
  { key: 'ALL', label: '전체' },
  { key: 'IN_PROGRESS', label: '진행 중' },
  { key: 'SCHEDULED', label: '예정됨' },
  { key: 'ENDED', label: '종료된 회의' },
];

export function countByTab(cards) {
  const counts = { ALL: cards.length, IN_PROGRESS: 0, SCHEDULED: 0, ENDED: 0 };
  cards.forEach((card) => {
    if (Object.hasOwn(counts, card.meetingStatus) && card.meetingStatus !== 'ALL') {
      counts[card.meetingStatus] += 1;
    }
  });
  return counts;
}

// 서버 순서(시작 시각 순)를 그대로 두고 거르기만 한다.
export function filterByTab(cards, tabKey) {
  return tabKey === 'ALL' ? cards : cards.filter((card) => card.meetingStatus === tabKey);
}

// 화면 순서: 진행 중 → 예정 카드를 위에, 회의록 카드(AI 요약·배포 상태가 있는 종료 회의)를 아래에 둔다.
// 각 묶음 안에서는 받은 순서를 그대로 둔다.
export function orderForDashboard(cards) {
  const live = cards.filter((card) => card.meetingStatus === 'IN_PROGRESS');
  const upcoming = cards.filter((card) => card.meetingStatus !== 'IN_PROGRESS' && card.meetingStatus !== 'ENDED');
  const ended = cards.filter((card) => card.meetingStatus === 'ENDED');
  return [...live, ...upcoming, ...ended];
}

// 최근 순: 시작 시각이 늦은 회의를 먼저 둔다. 시작 시각이 없으면 맨 뒤로 보내고, 같으면 받은 순서를 지킨다.
export function newestFirst(cards) {
  return [...cards].sort((a, b) => {
    const aStart = typeof a.startAt === 'string' ? a.startAt : '';
    const bStart = typeof b.startAt === 'string' ? b.startAt : '';
    return bStart.localeCompare(aStart);
  });
}

// 홈에서 처음 보이는 카드 수. 나머지는 '회의 전체 보기'를 눌러야 보인다.
export const DASHBOARD_PREVIEW_COUNT = 4;

// 전체 탭 미리보기의 칸: 진행 중 → 예정됨 → 배포됨 → 수정됨 순으로, 칸마다 그 상태의 가장 최근 회의 한 건.
// 배포와 수정이 모두 있는 회의는 카드 배지처럼 배포됨으로 본다.
const PREVIEW_SLOTS = ['IN_PROGRESS', 'SCHEDULED', 'PUBLISHED', 'EDITED'];

function previewSlotOf(card) {
  if (card.meetingStatus === 'IN_PROGRESS' || card.meetingStatus === 'SCHEDULED') return card.meetingStatus;
  if (card.meetingStatus !== 'ENDED') return null;
  if (hasText(card.publishedAt)) return 'PUBLISHED';
  if (hasText(card.lastEditorName)) return 'EDITED';
  return null;
}

// 탭과 펼침 여부에 따라 보일 카드(서버 카드 모양)와 숨긴 카드가 있는지 돌려준다.
// - 펼침: 그 탭의 카드 전부. 진행 중 → 예정 → 종료 순이고 각 묶음 안은 최근 순.
// - 접힘, 전체 탭: 진행 중·예정됨·배포됨·수정됨에서 가장 최근 회의 한 건씩(없는 상태는 건너뜀).
// - 접힘, 다른 탭: 그 탭에서 최근 순으로 DASHBOARD_PREVIEW_COUNT건.
export function selectDashboardCards(cards, tabKey, expanded) {
  const all = orderForDashboard(newestFirst(filterByTab(cards, tabKey)));
  let preview;
  if (tabKey === 'ALL') {
    const newest = newestFirst(cards);
    preview = PREVIEW_SLOTS.map((slot) => newest.find((card) => previewSlotOf(card) === slot)).filter(Boolean);
  } else {
    preview = all.slice(0, DASHBOARD_PREVIEW_COUNT);
  }
  return { visible: expanded ? all : preview, hasMore: all.length > preview.length };
}

// '2026-12-04T10:00:00'을 시간대 변환 없이 서버가 준 값 그대로 읽는다.
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

function partsOf(value) {
  const match = typeof value === 'string' ? DATE_TIME_PATTERN.exec(value) : null;
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  return { year, month, day, hour, minute };
}

// '14:00 - 15:00'. 끝 시각을 읽을 수 없으면 시작 시각만 보여 준다.
export function formatTimeRange(startAt, endAt) {
  const start = partsOf(startAt);
  if (!start) return null;
  const end = partsOf(endAt);
  const startText = `${start.hour}:${start.minute}`;
  return end ? `${startText} - ${end.hour}:${end.minute}` : startText;
}

// '2026.12.04'
export function formatDate(value) {
  const parts = partsOf(value);
  return parts ? `${parts.year}.${parts.month}.${parts.day}` : null;
}

// minutesStatus → 공통 AiSummaryStatusBadge의 status. null이나 모르는 값이면 배지를 쓰지 않는다.
const SUMMARY_BADGE_STATUS = {
  PENDING: 'waiting',
  PROCESSING: 'summarizing',
  COMPLETED: 'done',
  FAILED: 'failed',
};

export function summaryBadgeStatusOf(minutesStatus) {
  return SUMMARY_BADGE_STATUS[minutesStatus] ?? null;
}

// 종료 카드의 한 줄 요약 자리에 보일 글. 요약이 있으면 요약을, 없으면 요약 상태 안내를 보여 준다.
export function summaryTextOf({ minutesStatus, oneLineSummary }) {
  if (typeof oneLineSummary === 'string' && oneLineSummary.trim() !== '') {
    return { text: oneLineSummary, isNotice: false };
  }
  if (minutesStatus === 'PENDING' || minutesStatus === 'PROCESSING') {
    return { text: 'AI가 회의 내용을 요약하고 있습니다.', isNotice: true };
  }
  if (minutesStatus === 'FAILED') {
    return { text: 'AI 요약에 실패했습니다.', isNotice: true };
  }
  return { text: '아직 회의록 요약이 없습니다.', isNotice: true };
}

// 카드 버튼: 상태별 이름·모양과 이동할 경로. 이동만 하고 이동할 화면의 API는 여기서 부르지 않는다.
// 일정 상세는 routes.js의 meetingDetailPath(/meetings/:meetingId)를 쓴다. 경로가 정해지면 routes.js만 고친다.
export function cardActionOf({ meetingStatus, meetingId }) {
  if (meetingId === null || meetingId === undefined) return null;
  if (meetingStatus === 'IN_PROGRESS') {
    return { label: '회의실 입장', variant: 'live', to: meetingRoomPath(meetingId) };
  }
  if (meetingStatus === 'SCHEDULED') {
    return { label: '일정 상세', variant: 'secondary', to: meetingDetailPath(meetingId) };
  }
  if (meetingStatus === 'ENDED') {
    return { label: '회의록 열람', variant: 'secondary', to: meetingMinutesPath(meetingId) };
  }
  return null;
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function participantsText(names) {
  const list = Array.isArray(names) ? names.filter(hasText) : [];
  return list.length > 0 ? list.join(', ') : null;
}

// 종료 카드 배지: 회의록 상태(배포됨 → 수정됨 → AI 초안)를 먼저, 회의록이 아직 없으면 AI 요약 상태를 쓴다.
function endedBadgeOf(card) {
  if (hasText(card.publishedAt)) return { kind: 'minutes', status: 'published' };
  if (hasText(card.lastEditorName)) return { kind: 'minutes', status: 'edited' };
  if (card.minutesStatus === 'COMPLETED') return { kind: 'minutes', status: 'draft' };
  const summaryStatus = summaryBadgeStatusOf(card.minutesStatus);
  return summaryStatus ? { kind: 'summary', status: summaryStatus } : null;
}

// 서버 카드 한 장을 홈 대시보드 카드 모양(DashboardPage의 MeetingCard·MinutesCard)에 맞는 값으로 바꾼다.
// 값이 없으면 빈칸 대신 안내 글을 넣고, 정해지지 않은 meetingStatus는 null(그리지 않음)이다.
export function toDashboardCardView(card, index) {
  const key = card.meetingId ?? `card-${index}`;
  const title = hasText(card.title) ? card.title : '제목 없는 회의';
  const action = cardActionOf(card);

  if (card.meetingStatus === 'IN_PROGRESS' || card.meetingStatus === 'SCHEDULED') {
    const isLive = card.meetingStatus === 'IN_PROGRESS';
    return {
      key,
      type: 'meeting',
      status: isLive ? 'live' : 'scheduled',
      time: formatTimeRange(card.startAt, card.endAt) ?? '시각 미정',
      title,
      location: hasText(card.place) ? card.place : '장소 미정',
      attendees: participantsText(card.participants) ?? '참여자 없음',
      footerIcon: isLive ? 'broadcast' : 'clock-countdown',
      footerText: isLive ? '호스트 화면 송출 중' : '시작 시간에 맞춰 입장해 주세요',
      strongBorder: isLive,
      action,
    };
  }

  if (card.meetingStatus === 'ENDED') {
    const badge = endedBadgeOf(card);
    const isPublished = badge?.status === 'published';
    const isEdited = hasText(card.lastEditorName);
    let footer = { footerIcon: null, footerText: null };
    if (isPublished) footer = { footerIcon: 'file-pdf', footerText: 'PDF 다운로드 가능' };
    else if (isEdited) footer = { footerIcon: 'note-pencil', footerText: `수정됨 (${card.lastEditorName})` };
    return {
      key,
      type: 'minutes',
      badge,
      showPdf: isPublished,
      date: formatDate(card.startAt) ?? '날짜 미정',
      title,
      summary: summaryTextOf(card).text,
      ...footer,
      action,
    };
  }

  return null;
}

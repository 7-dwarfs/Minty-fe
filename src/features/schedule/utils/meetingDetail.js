import { toDateKey } from './calendar.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// 상세 화면에서 빼는 참여자: 초대를 거절했거나(DECLINED) 초대가 취소된(CANCELED) 사람
const HIDDEN_INVITE_STATUSES = ['DECLINED', 'CANCELED'];

export function getVisibleParticipants(participants) {
  return participants.filter((participant) => !HIDDEN_INVITE_STATUSES.includes(participant.inviteStatus));
}

// 'YYYY-MM-DDTHH:mm:ss(.SSS)'에서 날짜만 'YYYY. MM. DD.'로 바꾼다(Figma 「2026. 12. 09. 예약」).
export function formatReservedDate(createdAt) {
  const [year, month, day] = createdAt.slice(0, 10).split('-');
  return `${year}. ${month}. ${day}.`;
}

// 시작까지 남은 때(Figma Chip / D-day 「내일 14:00 시작」). 예정된 회의에만 쓴다.
// Figma에는 「내일」만 있어 오늘·모레 이후 문구는 정한 값이다 · 확인 필요
export function formatStartsIn(startAt, now = new Date()) {
  const time = startAt.slice(11, 16);
  const startDay = new Date(`${startAt.slice(0, 10)}T00:00:00`);
  const today = new Date(`${toDateKey(now)}T00:00:00`);
  const days = Math.round((startDay - today) / DAY_MS);
  if (days <= 0) return `오늘 ${time} 시작`;
  if (days === 1) return `내일 ${time} 시작`;
  return `${days}일 후 ${time} 시작`;
}

// 장소 줄의 회의 유형과 장소. 외부 회의의 상세 위치는 Figma처럼 괄호로 붙인다.
export function getMeetingPlace(meeting) {
  if (meeting.meetingRoomId) return { type: '내부 회의', name: meeting.meetingRoomName };
  const detail = meeting.locationDetail ? ` (${meeting.locationDetail})` : '';
  return { type: '외부 회의', name: `${meeting.location}${detail}` };
}

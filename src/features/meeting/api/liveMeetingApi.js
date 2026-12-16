import { apiClient } from '@/shared/api';

// 실시간 회의 입장 정보 조회 (BE #57).
// 응답: { role, title, organizer, attendeeCount, startedAt, serverTime, mediaState }
// 주최자가 아직 입장하지 않은 회의에 참여자가 조회하면 409가 온다.
// 조회만으로는 방이 만들어지거나 시작 시각이 기록되지 않는다.
export async function getLiveRoomInfo(meetingId) {
  const { data } = await apiClient.get(`/meetings/${meetingId}/room`);
  return data?.data ?? data;
}

// 회의 종료 (BE #59). 주최자만 호출할 수 있고, 진행 중이 아니면 409다.
// 응답: { meetingId, endedAt, status }
// 종료 알림(BROADCAST_ENDED)과 세션·방 정리는 서버가 함께 처리한다.
export async function endLiveMeeting(meetingId) {
  const { data } = await apiClient.post(`/meetings/${meetingId}/end`);
  return data?.data ?? data;
}

// 채팅 이력 조회 (BE #26, F-003-004). GET /api/meetings/{meetingId}/chat
// 응답 형태가 아직 확정 전이라, 같은 DTO 목록이라는 가정 아래
// ApiResponse 껍데기(data)와 목록 키(messages/content/items) 차이를 흡수한다.
// 항목 필드도 senderName/content/createdAt을 기본으로 하되 흔한 별칭을 받는다.
export function normalizeChatMessage(raw, fallbackMeetingId = null) {
  if (!raw || typeof raw !== 'object') return null;
  const content = raw.content ?? raw.message ?? raw.text;
  if (typeof content !== 'string' || !content.trim()) return null;
  const senderName =
    raw.senderName ?? raw.name ?? raw.author ?? raw.sender?.name ?? '참여자';
  const createdAt = raw.createdAt ?? raw.sentAt ?? raw.time ?? null;
  const meetingId = raw.meetingId ?? fallbackMeetingId;
  const id = raw.id ?? raw.messageId ?? null;
  return {
    // 서버 id가 없으면 이력/실시간 중복 제거용으로 내용 기반 키를 만든다.
    key: id != null ? `id:${id}` : `${meetingId}|${senderName}|${createdAt}|${content}`,
    id,
    meetingId,
    senderName,
    content,
    createdAt,
  };
}

function extractChatList(data) {
  const body = data?.data ?? data;
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return [];
  for (const key of ['messages', 'content', 'items', 'chatMessages']) {
    if (Array.isArray(body[key])) return body[key];
  }
  return body.content || body.message || body.text ? [body] : [];
}

export async function getChatHistory(meetingId) {
  const { data } = await apiClient.get(`/meetings/${meetingId}/chat`);
  return extractChatList(data)
    .map((raw) => normalizeChatMessage(raw, meetingId))
    .filter(Boolean);
}

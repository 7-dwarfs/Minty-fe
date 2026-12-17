import { apiClient } from '@/shared/api/client.js';

// 알림 API(7-dwarfs/Minty-be#27). 응답은 공통 형식 { status, message, data }이다.
// 알림 한 건: { notificationId, meetingId, type, message, readAt, createdAt }

export function toNotification(item) {
  if (!Number.isInteger(item?.notificationId) || typeof item.message !== 'string' || !item.createdAt) {
    throw new Error('알림 응답 형식이 올바르지 않습니다.');
  }
  return {
    notificationId: item.notificationId,
    meetingId: item.meetingId ?? null,
    type: item.type,
    message: item.message,
    readAt: item.readAt ?? null,
    createdAt: item.createdAt,
  };
}

// 내 알림 목록. BE가 최신순(createdAt·id 내림차순)으로 준다.
export async function getNotifications({ signal } = {}) {
  const response = await apiClient.get('/notifications', { signal });
  const items = response.data?.data;
  if (!Array.isArray(items)) throw new Error('알림 응답 형식이 올바르지 않습니다.');
  return items.map(toNotification);
}

// 알림 읽음 처리. 이미 읽은 알림이어도 BE는 처음 읽은 시각을 유지하고 성공으로 답한다.
export async function markNotificationAsRead(notificationId) {
  await apiClient.patch(`/notifications/${notificationId}/read`);
}

// 브라우저 EventSource는 Authorization 헤더를 붙일 수 없어 fetch 어댑터로 스트림을 받는다.
// 공통 클라이언트가 토큰·401 처리를 맡고, 10초짜리 일반 요청 제한은 구독에 적용하지 않는다.
export async function openNotificationStream({ signal } = {}) {
  let response;
  try {
    response = await apiClient.get('/notifications/stream', {
      adapter: 'fetch',
      responseType: 'stream',
      timeout: 0,
      headers: { Accept: 'text/event-stream' },
      signal,
    });
  } catch (error) {
    if (error?.status === 401 && !signal?.aborted) {
      // stream 타입의 오류 본문은 JSON이 아니다. 일반 인증 요청으로 기존 만료 처리를 거친다.
      await apiClient.get('/users/me', { signal });
    }
    throw error;
  }
  if (!response.headers['content-type']?.includes('text/event-stream') || !response.data?.getReader) {
    throw new Error('알림 스트림 응답 형식이 올바르지 않습니다.');
  }
  return response.data;
}

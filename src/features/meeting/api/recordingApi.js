import { apiClient } from '@/shared/api';

// 녹음 시작 (BE #119, F-003-002): 서버가 녹음 행을 만들고 1회용 입장권(ticket)을 준다.
// 주최자만, 끝나거나 취소된 회의가 아닐 때만 된다 (404·403·409).
// 응답은 ApiResponse 껍데기 안의 { recordingId, ticket, ticketExpiresInSeconds }다.
// 입장권은 30초 안에 녹음 전용 WebSocket의 START에 한 번만 쓸 수 있다.
export async function startRecording(meetingId) {
  const { data } = await apiClient.post(`/meetings/${meetingId}/recordings`);
  return data?.data ?? data;
}

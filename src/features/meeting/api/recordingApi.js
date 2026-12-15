import { apiClient } from '@/shared/api';

// 녹음 시작: 서버가 녹음 행을 만들고 1회용 입장권(ticket)을 준다.
// 경로와 응답 모양은 BE #49에서 정한 뒤 이 파일만 고친다.
export async function startRecording(meetingId) {
  const { data } = await apiClient.post(`/meetings/${meetingId}/recordings`);
  return data; // { recordingId, ticket }
}

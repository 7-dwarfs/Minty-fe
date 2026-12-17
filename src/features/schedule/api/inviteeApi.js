import { apiClient } from '@/shared/api/client.js';

// 서버가 로그인한 회원과 같은 조직의 초대 가능한 회원을 반환한다.
export async function getInvitees() {
  const response = await apiClient.get('/users/invitees');
  const invitees = response.data.data;
  if (!Array.isArray(invitees)) throw new Error('참여자 목록 응답 형식이 올바르지 않습니다.');
  return invitees;
}

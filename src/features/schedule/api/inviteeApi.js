import { apiClient } from '@/shared/api/client.js';

// 이름 또는 이메일로 실제 초대 대상 회원을 검색한다.
export async function searchInvitees(keyword) {
  const normalized = keyword.trim();
  if (normalized === '') return [];

  const response = await apiClient.get('/users/invitees', { params: { keyword: normalized } });
  const invitees = response.data.data;
  if (!Array.isArray(invitees)) throw new Error('참여자 검색 응답 형식이 올바르지 않습니다.');
  return invitees;
}

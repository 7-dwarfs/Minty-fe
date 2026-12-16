import { mockInvitees } from './mockInvitees.js';

// 이름 또는 이메일에 검색어가 들어간 초대 대상 목록을 받는다(백엔드 GET /invitees?keyword=).
// 지금은 임시 데이터를 돌려준다. 회의 예약 API를 붙이는 이슈(#11)에서 실제 요청으로 바꾼다.
export async function searchInvitees(keyword) {
  const normalized = keyword.trim().toLowerCase();
  if (normalized === '') return [];

  return mockInvitees.filter(
    (invitee) => invitee.name.toLowerCase().includes(normalized) || invitee.email.toLowerCase().includes(normalized),
  );
}

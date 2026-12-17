// 이름과 이메일에서 대소문자를 구분하지 않고 부분 일치로 찾는다.
export function filterInvitees(invitees, query) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return [];
  return invitees.filter((invitee) =>
    [invitee.name, invitee.email].some((value) => value?.toLowerCase().includes(keyword)),
  );
}

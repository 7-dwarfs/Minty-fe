import test from 'node:test';
import assert from 'node:assert/strict';
import { filterInvitees } from './inviteeSearch.js';

const members = [
  { memberId: 1, name: '김민지', email: 'Minji@example.com' },
  { memberId: 2, name: '박민수', email: null },
  { memberId: 3, name: '이서연', email: 'seoyeon@example.com' },
];

test('검색어 변경에 따라 이름 또는 이메일이 부분 일치하는 회원을 찾는다', () => {
  assert.deepEqual(filterInvitees(members, '민').map((member) => member.memberId), [1, 2]);
  assert.deepEqual(filterInvitees(members, ' 민지 ').map((member) => member.memberId), [1]);
  assert.deepEqual(filterInvitees(members, 'EXAMPLE.COM').map((member) => member.memberId), [1, 3]);
  assert.deepEqual(filterInvitees(members, '없는 이름'), []);
});

test('빈 검색어는 전체 회원 목록을 표시하지 않는다', () => {
  assert.deepEqual(filterInvitees(members, ''), []);
  assert.deepEqual(filterInvitees(members, '  '), []);
});

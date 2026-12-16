// 프로필 API 연동 전까지 화면에서 사용하는 예시 데이터
export const sampleProfile = {
  name: '김서연',
  nickname: '서연',
  phone: '010-2345-6789',
  email: 'seoyeon.kim@minty.kr',
  company: '(주)민티',
  department: '프로덕트 디자인팀',
  position: '리드',
  showPhoto: false,
  photoSrc: 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="80" text-anchor="middle" font-size="76">🐥</text></svg>',
  ),
};

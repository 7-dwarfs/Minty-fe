import { apiClient } from '@/shared/api';

function readProfile(response) {
  const profile = response?.data?.data;
  if (!profile || typeof profile !== 'object'
    || ![profile.name, profile.email, profile.phone].every(value => value === null || typeof value === 'string')
    || typeof profile.profileCompleted !== 'boolean') {
    throw new Error('프로필 정보를 읽을 수 없습니다.');
  }
  return profile;
}

export async function getProfile() {
  const response = await apiClient.get('/users/me/profile');
  return readProfile(response);
}

export async function updateProfile(changes) {
  const { departmentId, ...profileChanges } = changes;
  const payload = { ...profileChanges };
  if (Object.hasOwn(changes, 'departmentId')) payload.department = departmentId;
  const response = await apiClient.put('/users/me/profile', payload);
  return readProfile(response);
}

export async function requestAccountWithdrawal() {
  const response = await apiClient.post('/auth/withdrawal/github');
  const authorizationUrl = response?.data?.data?.authorizationUrl ?? response?.data?.authorizationUrl;
  if (typeof authorizationUrl !== 'string' || !/^https?:\/\//.test(authorizationUrl)) {
    throw new Error('탈퇴 재인증 주소를 받지 못했습니다.');
  }
  return authorizationUrl;
}

export async function findProfileDepartments(organizationId, keyword) {
  if (organizationId == null) throw new Error('소속 정보를 확인할 수 없습니다.');
  const response = await apiClient.get(`/organizations/${organizationId}/departments`, {
    params: { keyword },
  });
  const departments = response?.data?.data;
  if (!Array.isArray(departments)
    || departments.some(department => !Number.isInteger(department?.id) || typeof department.name !== 'string')) {
    throw new Error('부서 정보를 읽을 수 없습니다.');
  }
  return departments;
}

export function toProfile(data, previous = {}) {
  const imageUrl = Object.hasOwn(data, 'profileImageUrl')
    ? data.profileImageUrl
    : data.profile_image_url;
  const field = (key, previousKey = key) => (
    Object.hasOwn(data, key) ? data[key] ?? '' : previous[previousKey] ?? ''
  );
  return {
    ...previous,
    name: field('name'),
    nickname: field('nickname'),
    phone: field('phone'),
    email: field('email'),
    company: field('organizationName', 'company'),
    organizationId: Object.hasOwn(data, 'organizationId')
      ? data.organizationId ?? undefined
      : previous.organizationId,
    department: field('departmentName', 'department'),
    departmentId: Object.hasOwn(data, 'departmentId')
      ? data.departmentId ?? null
      : Object.hasOwn(data, 'department') ? data.department ?? null : previous.departmentId ?? null,
    position: field('position'),
    profileCompleted: data.profileCompleted,
    showPhoto: previous.showPhoto ?? true,
    photoSrc: typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl : undefined,
  };
}

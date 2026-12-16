import { apiClient } from '@/shared/api';

function readProfile(response) {
  const profile = response?.data?.data;
  if (!profile || typeof profile !== 'object'
    || typeof profile.name !== 'string'
    || typeof profile.email !== 'string'
    || typeof profile.phone !== 'string'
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
  return {
    ...previous,
    name: data.name ?? previous.name ?? '',
    nickname: data.nickname ?? '',
    phone: data.phone ?? '',
    email: data.email ?? '',
    company: data.organizationName ?? previous.company ?? '',
    organizationId: data.organizationId ?? previous.organizationId,
    department: data.departmentName ?? '',
    departmentId: data.departmentId ?? data.department ?? null,
    position: data.position ?? '',
    profileCompleted: data.profileCompleted,
    showPhoto: previous.showPhoto ?? true,
    photoSrc: typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl : undefined,
  };
}

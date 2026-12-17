import { apiClient } from '@/shared/api'

function readOptions(data) {
  if (!Array.isArray(data) || data.some((item) => !Number.isInteger(item?.id) || typeof item.name !== 'string')) {
    throw new Error('소속 정보를 읽을 수 없습니다.')
  }
  return data
}

export async function getCurrentName() {
  const response = await apiClient.get('/users/me')
  const name = response.data?.data?.name
  if (name != null && typeof name !== 'string') {
    throw new Error('이름 정보를 읽을 수 없습니다.')
  }
  return name ?? ''
}

export async function findOrganizations(keyword) {
  const response = await apiClient.get('/organizations', { params: { keyword } })
  return readOptions(response.data?.data)
}

export async function findDepartments(organizationId, keyword = '') {
  const response = await apiClient.get(`/organizations/${organizationId}/departments`, { params: { keyword } })
  return readOptions(response.data?.data)
}

export async function createProfile({ name, phone, organizationId, department, position }) {
  const response = await apiClient.post('/users/me/profile', {
    name,
    phone,
    organizationId,
    ...(department != null ? { department } : {}),
    ...(position ? { position } : {}),
  })
  return response.data?.data
}

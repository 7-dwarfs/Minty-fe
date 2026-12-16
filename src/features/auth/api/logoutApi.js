import { apiClient } from '@/shared/api';

export async function requestLogout() {
  await apiClient.post('/auth/logout');
}

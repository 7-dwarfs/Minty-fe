import axios from 'axios';
import { normalizeApiError } from './error.js';
import { clearAccessToken, getAccessToken } from './tokenStorage.js';

let authTokenGetter = null;
let unauthorizedHandler = null;

export function setAuthTokenGetter(fn) {
  authTokenGetter = typeof fn === 'function' ? fn : null;
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  let token;
  try {
    token = authTokenGetter ? authTokenGetter() : getAccessToken();
  } catch { token = null; }
  if (typeof token !== 'string' || token.trim() === '') return config;
  const headers = config.headers;
  let existing;
  if (headers && typeof headers.get === 'function') existing = headers.get('Authorization');
  else if (headers) existing = headers.Authorization;
  if (existing) return config;
  if (headers && typeof headers.set === 'function') {
    headers.set('Authorization', `Bearer ${token}`);
  } else {
    config.headers = { ...(config.headers || {}), Authorization: `Bearer ${token}` };
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    if (error && error.response) normalized.response = error.response;
    const alreadyNotified = Boolean(error && error.config && error.config.__mintyUnauthorizedNotified);
    const responseCode = error?.response?.data?.data?.code ?? normalized.code;
    if (normalized.status === 401 && ['TOKEN_EXPIRED', 'INVALID_TOKEN'].includes(responseCode) && !alreadyNotified) {
      if (error && error.config) error.config.__mintyUnauthorizedNotified = true;
      try {
        clearAccessToken();
        if (unauthorizedHandler) unauthorizedHandler(normalized, error);
        else if (typeof window !== 'undefined') window.location.assign('/login');
      } catch { /* ignore logout handler errors */ }
    }
    return Promise.reject(normalized);
  },
);

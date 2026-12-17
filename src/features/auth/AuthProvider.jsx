import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, setUnauthorizedHandler } from '@/shared/api';
import { clearAccessToken, getAccessToken, saveAccessToken } from '@/shared/api/tokenStorage.js';
import { requestLogout } from './api/logoutApi.js';
import { AuthContext } from './authContext.js';

function getTokenProblem(token) {
  if (typeof token !== 'string') return 'invalid';
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return 'invalid';
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!Number.isInteger(payload.exp)) return 'invalid';
    return payload.exp * 1000 > Date.now() ? null : 'expired';
  } catch {
    return 'invalid';
  }
}

const AUTH_NOTICES = {
  missing: '로그인 정보가 없어 로그인 화면으로 이동했습니다.',
  expired: '로그인 시간이 만료되어 다시 로그인해야 합니다.',
  invalid: '로그인 정보가 유효하지 않아 다시 로그인해야 합니다.',
};

function getApiTokenProblem(error) {
  return error?.response?.data?.data?.code === 'TOKEN_EXPIRED' ? 'expired' : 'invalid';
}

export default function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: 'checking', profileCompleted: false });
  const [retryCount, setRetryCount] = useState(0);
  const observedTokenRef = useRef(getAccessToken());

  const clearAuth = useCallback((reason = 'invalid') => {
    clearAccessToken();
    observedTokenRef.current = null;
    setAuth({ status: 'guest', profileCompleted: false, notice: AUTH_NOTICES[reason] });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((normalized) => clearAuth(getApiTokenProblem(normalized)));
    return () => setUnauthorizedHandler(null);
  }, [clearAuth]);

  useEffect(() => {
    let active = true;
    async function restoreAuth() {
      const token = getAccessToken();
      if (!token) {
        if (active) setAuth({ status: 'guest', profileCompleted: false });
        return;
      }
      const tokenProblem = getTokenProblem(token);
      if (tokenProblem) {
        if (active) clearAuth(tokenProblem);
        return;
      }

      try {
        const response = await apiClient.get('/users/me');
        if (!active) return;
        if (typeof response.data?.data?.profileCompleted !== 'boolean') {
          setAuth({ status: 'error', profileCompleted: false });
          return;
        }
        setAuth({ status: 'authenticated', profileCompleted: response.data.data.profileCompleted });
      } catch (error) {
        if (!active) return;
        if (error.status === 401) clearAuth(getApiTokenProblem(error));
        else setAuth({ status: 'error', profileCompleted: false });
      }
    }
    restoreAuth();
    return () => { active = false; };
  }, [clearAuth, retryCount]);

  useEffect(() => {
    function checkStoredToken() {
      const token = getAccessToken();
      const tokenProblem = token ? getTokenProblem(token) : null;
      if (token === observedTokenRef.current && !tokenProblem) return;
      observedTokenRef.current = token;
      if (!token || tokenProblem) {
        clearAuth(tokenProblem ?? 'missing');
      } else {
        setAuth({ status: 'checking', profileCompleted: false });
      }
      setRetryCount((count) => count + 1);
    }

    window.addEventListener('storage', checkStoredToken);
    window.addEventListener('focus', checkStoredToken);
    const interval = window.setInterval(checkStoredToken, 1000);
    return () => {
      window.removeEventListener('storage', checkStoredToken);
      window.removeEventListener('focus', checkStoredToken);
      window.clearInterval(interval);
    };
  }, [clearAuth]);

  const completeLogin = useCallback((token, profileCompleted) => {
    saveAccessToken(token);
    observedTokenRef.current = token;
    setAuth({ status: 'authenticated', profileCompleted, notice: null });
  }, []);

  const completeProfile = useCallback(() => {
    setAuth((current) => current.status === 'authenticated'
      ? { ...current, profileCompleted: true, notice: null }
      : current);
  }, []);

  const clearSession = useCallback(() => {
    clearAccessToken();
    observedTokenRef.current = null;
    setAuth({ status: 'guest', profileCompleted: false });
  }, []);

  const logout = useCallback(async () => {
    await requestLogout();
    clearSession();
  }, [clearSession]);

  const retry = useCallback(() => {
    setAuth({ status: 'checking', profileCompleted: false });
    setRetryCount((count) => count + 1);
  }, []);

  return <AuthContext.Provider value={{ ...auth, completeLogin, completeProfile, clearSession, logout, retry }}>{children}</AuthContext.Provider>;
}

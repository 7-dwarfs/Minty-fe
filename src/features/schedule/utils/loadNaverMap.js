// 네이버 지도 JavaScript API v3를 처음 필요할 때 한 번만 불러온다.
// Client ID는 네이버 클라우드 Maps Application key의 Client ID(VITE_NAVER_MAP_CLIENT_ID, 실제 값은 .env.local)다.
// Client ID가 없거나, 스크립트를 받지 못하거나, 네이버 인증이 실패하면 거절(reject)한다. 쓰는 쪽은 지도 자리 표시를 보여 준다.
const SCRIPT_URL = 'https://oapi.map.naver.com/openapi/v3/maps.js';

let loadingPromise = null;
let authFailed = false;
const authFailureListeners = new Set();

// 인증 실패는 스크립트를 받은 뒤(지도를 만든 뒤)에 올 수도 있다. 그때도 알 수 있게 구독을 받는다.
// 돌려주는 함수를 부르면 구독을 끝낸다.
export function onNaverMapAuthFailure(listener) {
  if (authFailed) listener();
  authFailureListeners.add(listener);
  return () => authFailureListeners.delete(listener);
}

export function loadNaverMap() {
  if (loadingPromise) return loadingPromise;

  const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
  if (!clientId) {
    loadingPromise = Promise.reject(new Error('VITE_NAVER_MAP_CLIENT_ID가 없습니다.'));
    return loadingPromise;
  }

  loadingPromise = new Promise((resolve, reject) => {
    // 등록하지 않은 도메인이거나 Client ID가 틀리면 네이버가 이 전역 함수를 부른다.
    window.navermap_authFailure = () => {
      authFailed = true;
      reject(new Error('네이버 지도 인증에 실패했습니다.'));
      authFailureListeners.forEach((listener) => listener());
    };

    const script = document.createElement('script');
    script.src = `${SCRIPT_URL}?ncpKeyId=${encodeURIComponent(clientId)}`;
    script.async = true;
    script.onload = () => {
      if (window.naver?.maps) resolve(window.naver.maps);
      else reject(new Error('네이버 지도를 불러오지 못했습니다.'));
    };
    script.onerror = () => reject(new Error('네이버 지도 스크립트를 받지 못했습니다.'));
    document.head.appendChild(script);
  });

  return loadingPromise;
}

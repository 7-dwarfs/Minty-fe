import { useSyncExternalStore } from 'react';

// CSS 미디어 쿼리가 맞는지 돌려준다. 공통 컴포넌트의 props(Card padding, Button fullWidth)를
// 화면 너비에 따라 바꿀 때 쓴다.
export default function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

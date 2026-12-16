import { useEffect, useState } from 'react';
import { getMeetingRooms } from '../api/roomApi.js';

// 고른 시간의 회의실 목록을 불러온다. 시간이 없으면(startAt·endAt이 null) 요청하지 않는다.
// 시간이 바뀌거나 reloadKey가 바뀌면 다시 요청하고, 늦게 온 이전 응답은 버린다.
// status: 'idle'(시간 없음) · 'loading' · 'error' · 'done'
export default function useMeetingRooms(startAt, endAt, reloadKey) {
  const [state, setState] = useState({ key: null, status: 'idle', rooms: [] });
  const key = startAt && endAt ? `${startAt}|${endAt}|${reloadKey}` : null;

  useEffect(() => {
    if (!key) return undefined;
    let active = true;
    getMeetingRooms({ startAt, endAt })
      .then((rooms) => {
        if (active) setState({ key, status: 'done', rooms });
      })
      .catch(() => {
        if (active) setState({ key, status: 'error', rooms: [] });
      });
    return () => {
      active = false;
    };
  }, [key, startAt, endAt]);

  if (!key) return { status: 'idle', rooms: [] };
  // 이번 시간의 응답이 아직 오지 않았으면 불러오는 중이다.
  if (state.key !== key) return { status: 'loading', rooms: [] };
  return state;
}

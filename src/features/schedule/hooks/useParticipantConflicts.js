import { useEffect, useState } from 'react';
import { getParticipantConflicts } from '../api/reservationApi.js';

// 고른 시간에 다른 회의가 있는 참여자를 불러온다. 시간이 없으면(range가 null) 요청하지 않는다.
// 시간·참여자·reloadKey가 바뀌면 다시 요청하고, 늦게 온 이전 응답은 버린다.
// status: 'idle'(시간 없음) · 'loading' · 'error' · 'done'
export default function useParticipantConflicts(range, memberIds, reloadKey, enabled = true) {
  const [state, setState] = useState({ key: null, status: 'idle', conflicts: [] });
  const memberKey = memberIds.join(',');
  const key = enabled && range ? `${range.startAt}|${range.endAt}|${memberKey}|${reloadKey}` : null;
  const startAt = range?.startAt;
  const endAt = range?.endAt;

  useEffect(() => {
    if (!key) return undefined;
    let active = true;
    const ids = memberKey === '' ? [] : memberKey.split(',').map(Number);
    getParticipantConflicts({ startAt, endAt, memberIds: ids })
      .then((conflicts) => {
        if (active) setState({ key, status: 'done', conflicts });
      })
      .catch(() => {
        if (active) setState({ key, status: 'error', conflicts: [] });
      });
    return () => {
      active = false;
    };
  }, [key, startAt, endAt, memberKey]);

  if (!key) return { status: 'idle', conflicts: [] };
  // 이번 조건의 응답이 아직 오지 않았으면 불러오는 중이다.
  if (state.key !== key) return { status: 'loading', conflicts: [] };
  return state;
}

import { useCallback, useEffect, useState } from 'react';
import { getDashboardCards } from '../api/dashboardCardApi.js';

// 홈 회의 카드 목록을 불러온다. status: 'loading' · 'success' · 'error'
export default function useDashboardCards() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    getDashboardCards({ signal: controller.signal }).then(
      (cards) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, cards, status: 'success', error: null });
        }
      },
      (error) => {
        if (!controller.signal.aborted) {
          setResult({ attempt, cards: [], status: 'error', error });
        }
      },
    );
    return () => controller.abort();
  }, [attempt]);

  // 다시 시도 직후 이전 결과가 잠깐 보이지 않게 이번 시도의 결과만 쓴다.
  const current = result?.attempt === attempt
    ? result
    : { cards: [], status: 'loading', error: null };

  return { cards: current.cards, status: current.status, error: current.error, reload };
}

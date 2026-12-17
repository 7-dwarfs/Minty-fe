import { openNotificationStream, toNotification } from './notificationApi.js';
import { readSseStream } from '../utils/sse.js';

// 연결마다 서버의 connect 이후 목록을 다시 받아 연결이 없던 동안의 누락을 채운다.
// 정리 함수는 진행 중 요청·본문 읽기와 재연결 타이머를 모두 끝낸다.
export function subscribeNotifications({ onConnect, onNotification }) {
  const controller = new AbortController();
  let timer;
  let retry = 3000;
  let delay = retry;

  async function connect() {
    try {
      const stream = await openNotificationStream({ signal: controller.signal });
      await readSseStream(stream, {
        signal: controller.signal,
        onRetry: (value) => {
          if (Number.isFinite(value)) retry = Math.min(30000, Math.max(1000, value));
        },
        onEvent: ({ event, data }) => {
          if (controller.signal.aborted) return;
          if (event === 'connect') {
            delay = retry;
            onConnect();
          } else if (event === 'notification') {
            onNotification(toNotification(JSON.parse(data).data));
          }
        },
      });
    } catch (error) {
      // 401은 공통 인증 흐름이 처리한다. 권한 오류에 무한 재연결하지 않는다.
      if (controller.signal.aborted || [401, 403].includes(error?.status)) return;
    }
    if (!controller.signal.aborted) {
      timer = setTimeout(connect, delay);
      delay = Math.min(30000, delay * 2);
    }
  }

  void connect();
  return () => {
    controller.abort();
    clearTimeout(timer);
  };
}

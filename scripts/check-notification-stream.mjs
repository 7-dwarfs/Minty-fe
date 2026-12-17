// 테스트 HTTP 서버의 실제 SSE 연결로 인증 헤더·재연결·본문 취소·401 처리를 확인한다.
// 실행: node scripts/check-notification-stream.mjs (실제 계정·DB·비밀값 불필요)
import assert from 'node:assert/strict';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: () => null, removeItem: () => {},
} });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const connections = [];
let mode = 'stream';
let streamRequests = 0;
let authChecks = 0;
const httpServer = http.createServer((request, response) => {
  assert.equal(request.headers.authorization, 'Bearer fake-notification-stream-token');
  if (request.url === '/api/users/me') {
    authChecks += 1;
    response.writeHead(401, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ data: { code: 'INVALID_TOKEN', reason: '검증 오류' } }));
    return;
  }
  assert.equal(request.url, '/api/notifications/stream');
  assert.equal(request.headers.accept, 'text/event-stream');
  streamRequests += 1;
  if (mode === 'unauthorized') {
    response.writeHead(401, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ data: { code: 'INVALID_TOKEN' } }));
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  response.write('event: connect\nretry: 1000\ndata: {"data":null}\n\n');
  connections.push(response);
});
await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));

const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-check-notification-stream', import.meta.url)),
  envDir: false,
  server: { middlewareMode: true, watch: null },
  appType: 'custom',
  logLevel: 'error',
});
async function waitFor(predicate) {
  for (let i = 0; i < 150; i += 1) {
    if (predicate()) return;
    await pause(20);
  }
  throw new Error('알림 스트림 검사 시간 초과');
}
let stop = () => {};
try {
  const { apiClient, setAuthTokenGetter, setUnauthorizedHandler } = await vite.ssrLoadModule('/src/shared/api/client.js');
  const { subscribeNotifications } = await vite.ssrLoadModule('/src/features/notification/api/notificationStream.js');
  apiClient.defaults.baseURL = `http://127.0.0.1:${httpServer.address().port}/api`;
  apiClient.defaults.timeout = 50;
  setAuthTokenGetter(() => 'fake-notification-stream-token');
  let connects = 0;
  const notifications = [];
  stop = subscribeNotifications({ onConnect: () => { connects += 1; }, onNotification: (item) => notifications.push(item) });
  await waitFor(() => connects === 1);
  await pause(150);
  assert.equal(streamRequests, 1, '일반 요청 제한(50ms)이 스트림을 닫지 않는다');
  const row = { notificationId: 1, meetingId: 2, type: 'MEETING_INVITED', message: '회의 초대', createdAt: '2026-12-17T14:00:00' };
  connections.at(-1).write(': heartbeat\r\nevent: notification\r\n');
  connections.at(-1).write(`data: ${JSON.stringify({ data: row })}\r\n\r\n`);
  await waitFor(() => notifications.length === 1);
  assert.equal(notifications[0].message, '회의 초대');
  connections.at(-1).end();
  await waitFor(() => connects === 2);
  connections.at(-1).write('event: notification\ndata: invalid-json\n\n');
  await waitFor(() => connects === 3);
  const last = connections.at(-1);
  stop();
  await waitFor(() => last.destroyed);
  const before = streamRequests;
  await pause(1200);
  assert.equal(streamRequests, before, '구독 종료 뒤 재연결하지 않는다');

  mode = 'unauthorized';
  let unauthorizedCalls = 0;
  setUnauthorizedHandler(() => { unauthorizedCalls += 1; });
  stop = subscribeNotifications({ onConnect: () => assert.fail('401 연결'), onNotification: () => assert.fail('401 알림') });
  await waitFor(() => unauthorizedCalls === 1);
  const after401 = streamRequests;
  await pause(1200);
  assert.equal(streamRequests, after401, '401 응답에 반복 연결하지 않는다');
  assert.equal(authChecks, 1, '스트림 401도 일반 인증 요청으로 공통 만료 처리를 따른다');
  console.log('PASS: 실제 HTTP SSE·Bearer·heartbeat·이벤트·timeout 해제·EOF/잘못된 이벤트 재연결·해제·401 공통 인증 처리');
} finally {
  stop();
  httpServer.closeAllConnections();
  await new Promise((resolve) => httpServer.close(resolve));
  await vite.close();
}

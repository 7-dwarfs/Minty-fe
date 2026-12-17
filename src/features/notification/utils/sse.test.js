import assert from 'node:assert/strict';
import test from 'node:test';
import { createSseParser, readSseStream } from './sse.js';

test('줄·이벤트 경계가 청크와 달라도 CRLF·CR·LF와 여러 data 줄을 읽는다', () => {
  const events = [];
  const retries = [];
  const parse = createSseParser((event) => events.push(event), (value) => retries.push(value));
  const text = ': heartbeat\r\nevent: connect\r\nretry: 3000\r\ndata: {"data":null}\r\n\r\nevent: notification\rdata: 첫 줄\rdata: 둘째 줄\r\revent: ignored\ndata: 마지막\n\n';
  for (const character of text) parse(character);
  assert.deepEqual(events, [
    { event: 'connect', data: '{"data":null}' },
    { event: 'notification', data: '첫 줄\n둘째 줄' },
    { event: 'ignored', data: '마지막' },
  ]);
  assert.deepEqual(retries, [3000]);
});

test('주석·알 수 없는 필드·잘못된 retry는 무시하고 끝나지 않은 이벤트를 보내지 않는다', () => {
  const events = [];
  const retries = [];
  const parse = createSseParser((event) => events.push(event), (value) => retries.push(value));
  parse(': heartbeat\nid: 42\nretry: -1\nretry: a\n\ndata: unfinished');
  assert.deepEqual(events, []);
  assert.deepEqual(retries, []);
});

test('UTF-8 한글 문자가 바이트마다 잘려도 디코딩한다', async () => {
  const bytes = new TextEncoder().encode('event: notification\ndata: 회의 초대\n\n');
  const events = [];
  const stream = new ReadableStream({ start(controller) {
    for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
    controller.close();
  } });
  await readSseStream(stream, { signal: new AbortController().signal, onEvent: (event) => events.push(event) });
  assert.deepEqual(events, [{ event: 'notification', data: '회의 초대' }]);
});

test('로그아웃·해제 시 응답을 기다리던 reader도 취소한다', async () => {
  const controller = new AbortController();
  let canceled = false;
  const stream = new ReadableStream({ cancel() { canceled = true; } });
  const done = readSseStream(stream, { signal: controller.signal, onEvent: () => assert.fail('이벤트 없음') });
  controller.abort();
  await done;
  assert.equal(canceled, true);
});

test('닫히지 않은 거대한 이벤트는 연결을 중단해 메모리가 계속 늘지 않게 한다', () => {
  const parse = createSseParser(() => {});
  assert.throws(() => parse('data: ' + 'a'.repeat(1024 * 1024)), /너무 큽니다/);
});

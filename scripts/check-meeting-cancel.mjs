// 실제 자격증명과 서버 없이 취소 API의 인증 헤더·DELETE·204·오류 전달을 검증한다.
// 실행: node scripts/check-meeting-cancel.mjs
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import axios from 'axios';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-check-meeting-cancel', import.meta.url)),
  envDir: false,
  define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') },
  server: { middlewareMode: true, watch: null },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { apiClient, setAuthTokenGetter } = await server.ssrLoadModule('/src/shared/api/client.js');
  const { cancelMeeting } = await server.ssrLoadModule('/src/features/schedule/api/meetingApi.js');
  const { getMeetingCancelError } = await server.ssrLoadModule('/src/features/schedule/utils/meetingCancel.js');
  setAuthTokenGetter(() => 'fake-cancel-test-token');
  let status = 204;
  let calls = 0;
  apiClient.defaults.adapter = async (config) => {
    calls += 1;
    assert.equal(config.method, 'delete');
    assert.equal(config.url, '/meetings/26');
    assert.equal(config.headers.get('Authorization'), 'Bearer fake-cancel-test-token');
    assert.equal(config.data, undefined);
    const data = status === 204 ? '' : { data: { reason: '이미 취소된 회의입니다.' } };
    const response = { status, statusText: String(status), data, config, headers: {} };
    if (!config.validateStatus(status)) {
      throw new axios.AxiosError('cancel test error', 'ERR_BAD_REQUEST', config, {}, response);
    }
    return response;
  };
  assert.equal(await cancelMeeting(26), undefined, '204를 JSON으로 파싱하지 않는다');
  for (status of [401, 403, 404, 409, 500]) {
    await assert.rejects(cancelMeeting(26), (error) => {
      assert.equal(error.status, status);
      assert.ok(getMeetingCancelError(error));
      if (status === 409) assert.equal(getMeetingCancelError(error), '이미 취소된 회의입니다.');
      return true;
    });
  }
  assert.equal(calls, 6);
  const { default: ConfirmDialog } = await server.ssrLoadModule('/src/shared/components/ConfirmDialog/index.js');
  const props = { open: true, title: '확인', children: '회의 정보' };
  const normalDialog = renderToStaticMarkup(createElement(ConfirmDialog, props));
  assert.doesNotMatch(normalDialog, /disabled|aria-busy/);
  const busyDialog = renderToStaticMarkup(createElement(ConfirmDialog, { ...props, variant: 'meeting', busy: true }));
  assert.match(busyDialog, /aria-busy="true"/);
  assert.equal((busyDialog.match(/disabled=""/g) ?? []).length, 2);
  console.log('PASS: 취소 DELETE·인증 헤더·204 응답·401/403/404/409/500 오류 전달·공통 확인 모달 기본/처리 중 상태');
} finally {
  await server.close();
}

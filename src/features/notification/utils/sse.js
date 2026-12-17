// 네트워크 청크와 SSE 줄/이벤트 경계는 다르다. CRLF·CR·LF, 여러 data 줄, heartbeat 주석을 처리한다.
export function createSseParser(onEvent, onRetry = () => {}) {
  let line = '';
  let skipLf = false;
  let event = '';
  let data = [];
  let size = 0;

  function consumeLine() {
    if (line === '') {
      if (data.length) onEvent({ event: event || 'message', data: data.join('\n') });
      event = '';
      data = [];
      size = 0;
    } else if (!line.startsWith(':')) {
      const separator = line.indexOf(':');
      const field = separator < 0 ? line : line.slice(0, separator);
      const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');
      if (field === 'event') event = value;
      if (field === 'data') data.push(value);
      if (field === 'retry' && /^\d+$/.test(value)) onRetry(Number(value));
    }
    line = '';
  }

  return (chunk) => {
    for (const character of chunk) {
      if (skipLf && character === '\n') { skipLf = false; continue; }
      skipLf = false;
      if (character === '\r' || character === '\n') {
        consumeLine();
        skipLf = character === '\r';
      } else {
        line += character;
        size += 1;
        if (size > 1024 * 1024) throw new Error('알림 이벤트가 너무 큽니다.');
      }
    }
  };
}

export async function readSseStream(stream, { signal, onEvent, onRetry }) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const parse = createSseParser(onEvent, onRetry);
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!signal.aborted) parse(decoder.decode(value, { stream: true }));
    }
  } finally {
    signal.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

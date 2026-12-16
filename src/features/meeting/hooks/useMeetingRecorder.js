import { useCallback, useEffect, useRef, useState } from 'react';
import { startRecording } from '../api/recordingApi.js';

// 녹음 형식은 팀 결정(2026-12-11): WebM/Opus 32kbps, 1초 조각.
const MIME_TYPE = 'audio/webm;codecs=opus';
const AUDIO_BITS_PER_SECOND = 32000;
const TIMESLICE_MS = 1000;

// 서버는 1000으로 닫힌 연결만 "정상 종료된 녹음"으로 본다.
const NORMAL_CLOSE = 1000;

// 화면이 보는 상태. 'idle' → 'starting' → 'recording' → 'stopping' → 'idle', 문제가 생기면 'error'
export const RECORDER_STATUS = {
  IDLE: 'idle',
  STARTING: 'starting',
  RECORDING: 'recording',
  STOPPING: 'stopping',
  ERROR: 'error',
};

const MESSAGES = {
  UNSUPPORTED: '이 브라우저에서는 녹음할 수 없어요. 최신 Chrome에서 열어 주세요.',
  PERMISSION_DENIED:
    '마이크 권한이 거부되었어요. 주소창의 사이트 설정에서 마이크를 허용한 뒤 다시 시작해 주세요.',
  NO_MICROPHONE: '연결된 마이크를 찾지 못했어요. 마이크를 연결한 뒤 다시 시작해 주세요.',
  MICROPHONE_BUSY: '다른 프로그램이 마이크를 쓰고 있어요. 그 프로그램을 닫고 다시 시작해 주세요.',
  MICROPHONE_FAILED: '마이크를 켜지 못했어요.',
  START_FAILED: '녹음을 시작하지 못했어요.',
  DISCONNECTED: '서버 연결이 끊겨 녹음을 멈췄어요. 다시 시작하면 새 녹음으로 시작해요.',
};

function recordingSocketUrl() {
  // 개발 서버에서는 Vite가 /ws를 BE(또는 가짜 서버)로 넘겨 준다(vite.config.js).
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${protocol}://${window.location.host}/ws`;
}

// MediaRecorder가 없는 브라우저(IE, 14.1 이전 Safari)와 WebM/Opus를 못 만드는 브라우저(18.4 이전 Safari),
// https가 아니라서 마이크 API가 막힌 페이지를 한 번에 걸러 낸다.
function isRecordingSupported() {
  return (
    typeof MediaRecorder !== 'undefined' &&
    MediaRecorder.isTypeSupported(MIME_TYPE) &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

function microphoneErrorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return MESSAGES.PERMISSION_DENIED;
    case 'NotFoundError':
      return MESSAGES.NO_MICROPHONE;
    case 'NotReadableError':
      return MESSAGES.MICROPHONE_BUSY;
    default:
      return MESSAGES.MICROPHONE_FAILED;
  }
}

function stopTracks(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

// 녹음 전용 WebSocket을 열고 START를 보낸 뒤, 서버가 STARTED로 답하면 그 소켓을 돌려준다.
// STARTED 전에 오디오 조각을 보내면 서버가 연결을 닫으므로, 녹음기는 이 Promise가 끝난 뒤에 켠다.
function openRecordingSocket(ticket) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(recordingSocketUrl());
    socket.binaryType = 'arraybuffer';
    const requestId = crypto.randomUUID();

    socket.onopen = () => {
      socket.send(JSON.stringify({ domain: 'RECORDING', type: 'START', requestId, payload: { ticket } }));
    };

    socket.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (message.domain !== 'RECORDING' || message.requestId !== requestId) return;

      if (message.type === 'STARTED') {
        socket.onmessage = null;
        resolve(socket);
      } else if (message.type === 'ERROR') {
        socket.onclose = null;
        socket.close();
        reject(new Error(message.payload?.code ?? 'RECORDING_ERROR'));
      }
    };

    // 에러가 나면 close도 이어서 오므로, 실패는 onclose 한 곳에서 처리한다.
    socket.onclose = (event) => {
      reject(new Error(`socket closed before STARTED (code=${event.code})`));
    };
  });
}

/**
 * 회의 음성 녹음 훅 (Minty-fe #42).
 * 마이크 권한 → 시작 API → 녹음 전용 WebSocket → START/STARTED → MediaRecorder 1초 조각을 바이너리로 전송.
 */
export function useMeetingRecorder(meetingId) {
  const [status, setStatus] = useState(RECORDER_STATUS.IDLE);
  const [error, setError] = useState(null); // 화면에 보여 줄 안내 문구
  const [elapsedSeconds, setElapsedSeconds] = useState(0); // REC 배지 경과 시간

  // 마이크·녹음기·소켓은 화면에 그릴 값이 아니고, 이벤트 처리 함수가 항상 "지금 것"을 봐야 해서 ref에 둔다.
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const socketRef = useRef(null);
  // 시작 도중(await 사이)에 정리되면 이 번호가 바뀐다. 늦게 도착한 마이크·소켓을 버리는 데 쓴다.
  const attemptRef = useRef(0);
  const startedAtRef = useRef(null);
  const stopResolveRef = useRef(null);

  const fail = useCallback((message) => {
    setError(message);
    setStatus(RECORDER_STATUS.ERROR);
  }, []);

  // 마이크·녹음기·소켓을 모두 정리한다. 여러 번 불려도 안전하다.
  const cleanup = useCallback(() => {
    attemptRef.current += 1;

    const recorder = recorderRef.current;
    if (recorder) {
      // 정상 정지(onstop) 흐름이 아닌 중단이므로, 남은 이벤트가 상태를 덮어쓰지 않게 끊고 멈춘다.
      recorder.ondataavailable = null;
      recorder.onstop = null;
      if (recorder.state !== 'inactive') recorder.stop();
    }

    stopTracks(streamRef.current); // 트랙을 멈춰야 브라우저의 마이크 사용 표시가 꺼진다.

    const socket = socketRef.current;
    if (socket) {
      socket.onclose = null; // 우리가 닫는 것이므로 "끊겼어요" 안내를 띄우지 않는다.
      if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    }

    streamRef.current = null;
    recorderRef.current = null;
    socketRef.current = null;
    startedAtRef.current = null;
    stopResolveRef.current?.();
    stopResolveRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setError(null);

    if (!isRecordingSupported()) {
      fail(MESSAGES.UNSUPPORTED);
      return;
    }

    setElapsedSeconds(0);
    setStatus(RECORDER_STATUS.STARTING);
    const attempt = ++attemptRef.current;
    const isCancelled = () => attempt !== attemptRef.current;

    // 1) 마이크 권한을 먼저 받는다. 거부하면 서버에 빈 녹음이 생기지 않는다.
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
    } catch (e) {
      if (!isCancelled()) fail(microphoneErrorMessage(e));
      return;
    }
    if (isCancelled()) {
      stopTracks(stream);
      return;
    }
    streamRef.current = stream;

    try {
      // 2) 녹음 행을 만들고 입장권을 받는다. 3) 녹음 전용 소켓을 열고 STARTED를 기다린다.
      const { ticket } = await startRecording(meetingId);
      if (isCancelled()) return;
      const socket = await openRecordingSocket(ticket);
      if (isCancelled()) {
        socket.onclose = null;
        socket.close();
        return;
      }
      socketRef.current = socket;

      // 녹음 중에 연결이 끊기면 녹음을 멈추고 안내한다. 다시 시작하면 새 녹음(새 입장권)이 된다.
      socket.onclose = () => {
        cleanup();
        fail(MESSAGES.DISCONNECTED);
      };

      // 4) 1초마다 조각을 만들어 그대로 바이너리로 보낸다.
      const recorder = new MediaRecorder(stream, {
        mimeType: MIME_TYPE,
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0 && socket.readyState === WebSocket.OPEN) {
          socket.send(event.data);
        }
      };

      // stop() 뒤에는 마지막 dataavailable이 먼저 오고 stop이 온다. 그래서 소켓은 여기서 닫아야 마지막 1초까지 간다.
      recorder.onstop = () => {
        socket.onclose = null;
        socket.close(NORMAL_CLOSE);
        cleanup();
        setStatus(RECORDER_STATUS.IDLE);
      };

      recorder.start(TIMESLICE_MS);
      startedAtRef.current = Date.now();
      setStatus(RECORDER_STATUS.RECORDING);
    } catch {
      if (isCancelled()) return;
      cleanup();
      fail(MESSAGES.START_FAILED);
    }
  }, [meetingId, cleanup, fail]);

  // 마지막 조각까지 보내고 소켓을 닫은 뒤에 끝나는 Promise를 돌려준다.
  // 회의 종료 전에 녹음을 먼저 마무리할 때 기다리는 용도다.
  // onstop이 오지 않아도 회의 종료가 막히지 않게 3초 뒤에는 그냥 끝낸다.
  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'recording') return Promise.resolve();
    setStatus(RECORDER_STATUS.STOPPING);
    const stopped = new Promise((resolve) => {
      stopResolveRef.current = resolve;
      setTimeout(resolve, 3000);
    });
    recorder.stop(); // 소켓은 onstop에서 닫는다.
    return stopped;
  }, []);

  // REC 경과 시간은 녹음 중에만 1초마다 센다.
  useEffect(() => {
    if (status !== RECORDER_STATUS.RECORDING) return undefined;
    const tick = () => {
      if (startedAtRef.current) {
        setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [status]);

  // 화면을 떠나면(언마운트) 녹음이 남지 않게 정리한다.
  useEffect(() => cleanup, [cleanup]);

  return { status, error, elapsedSeconds, start, stop };
}

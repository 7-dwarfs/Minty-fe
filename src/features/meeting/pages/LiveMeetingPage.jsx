import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import AttendeeChip from '@/shared/components/AttendeeChip';
import Avatar from '@/shared/components/Avatar';
import Button from '@/shared/components/Button';
import ChatMessage from '@/shared/components/ChatMessage';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import CountBadge from '@/shared/components/CountBadge';
import EmptyState from '@/shared/components/EmptyState';
import Icon from '@/shared/components/Icon';
import IconButton from '@/shared/components/IconButton';
import Logo from '@/shared/components/Logo';
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge';
import RoleBadge from '@/shared/components/RoleBadge';
import { getAccessToken } from '@/shared/api/tokenStorage.js';
import { endLiveMeeting, getLiveRoomInfo } from '../api/liveMeetingApi.js';
import { CHAT_MAX_LENGTH, useLiveMeeting } from '../hooks/useLiveMeeting.js';
import { RECORDER_STATUS, useMeetingRecorder } from '../hooks/useMeetingRecorder.js';
import styles from './LiveMeetingPage.module.css';

// 실시간 송출 화면 (F-003-003, Figma 민-트-최종본 4프레임, 실시간 자막 없음)
// 공통 레이아웃(WorkspaceLayout: 사이드바+헤더+푸터) 안에 들어가므로 자체 rail은 두지 않는다.
// 호스트 화면·음성 송출 중심. 공통 컴포넌트(src/shared)는 import만 하고 고치지 않는다.
// - 입장 정보: GET /api/meetings/{id}/room (#57) 제목·역할·시작 시각 표시,
//   참여자가 주최자 입장 전에 조회하면 409라 대기 화면에서 다시 확인한다.
// - 역할은 서버가 결정한다 (JOINED.role). 토큰은 로그인 연동이 저장한 값을 읽는다.
// - 주최자 끊김 30초 유예(#58)는 대기 화면으로 보여준다.
// - 회의 종료: POST /api/meetings/{id}/end (#59), 주최자만.
// - 채팅(F-003-004): 같은 WebSocket CHAT 도메인 SEND/MESSAGE + 이력 조회.
//   서버가 발신자 포함 전원에게 되돌려주므로 로컬 에코는 하지 않는다.
// - 녹음(F-003-002, #62): 주최자만 시작할 수 있고, 녹음 전용 WebSocket으로
//   마이크 음성(WebM/Opus 1초 조각)을 보낸다. 녹음 종료 버튼은 두지 않고,
//   회의 종료 시 녹음을 먼저 마무리한 뒤 회의를 종료한다.
export default function LiveMeetingPage() {
  const { meetingId: meetingIdParam } = useParams();
  const meetingId = Number(meetingIdParam);
  const navigate = useNavigate();
  const {
    phase,
    error,
    role,
    participants,
    notify,
    muted,
    sharing,
    hasRemoteStream,
    remoteMediaState,
    hostDisconnected,
    joinedAt,
    chatMessages,
    sendChat,
    videoRef,
    join,
    leave,
    startSharing,
    stopSharing,
    toggleMute,
  } = useLiveMeeting();

  const [roomInfo, setRoomInfo] = useState(null);
  const validMeetingId = Number.isInteger(meetingId) && meetingId > 0;
  const [roomState, setRoomState] = useState(validMeetingId ? 'loading' : 'error');
  const [roomError, setRoomError] = useState(
    validMeetingId ? null : '회의 ID가 올바르지 않아요.',
  );
  const [chatInput, setChatInput] = useState('');
  const [chatInputError, setChatInputError] = useState(null);
  const chatListRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const allowLeaveRef = useRef(false);
  const [ending, setEnding] = useState(false);
  const [participantListOpen, setParticipantListOpen] = useState(false);
  const participantWrapRef = useRef(null);
  const participantListId = useId();
  const joinStartedRef = useRef(false);
  const {
    status: recorderStatus,
    error: recorderError,
    elapsedSeconds: recorderElapsed,
    start: startRecording,
    stop: stopRecording,
  } = useMeetingRecorder(meetingId);
  const recorderErrorRef = useRef(null);

  const loadRoomInfo = useCallback(() => {
    if (!validMeetingId) return Promise.resolve();
    return getLiveRoomInfo(meetingId).then(
      (info) => {
        if (!getAccessToken()) {
          setRoomState('denied');
          setRoomError('로그인이 필요해요.');
          return;
        }
        setRoomInfo(info);
        setRoomState('ready');
        setRoomError(null);
      },
      (err) => {
        if (err?.status === 409) {
          // 참여자 + 주최자 미입장. 주최자가 들어오면 조회가 성공한다.
          setRoomState('waiting');
        } else if (err?.status === 403 || err?.status === 404) {
          setRoomState('denied');
          setRoomError(
            err.status === 403
              ? '이 회의에 입장할 권한이 없어요.'
              : '회의를 찾을 수 없어요.',
          );
        } else {
          setRoomState('error');
          setRoomError('입장 정보를 불러오지 못했어요. 백엔드가 실행 중인지 확인해 주세요.');
        }
      },
    );
  }, [meetingId, validMeetingId]);

  useEffect(() => {
    loadRoomInfo();
  }, [loadRoomInfo]);

  // 주최자 입장 대기 중에는 주기적으로 다시 확인한다.
  useEffect(() => {
    if (roomState !== 'waiting') return undefined;
    const timer = setInterval(loadRoomInfo, 5000);
    return () => clearInterval(timer);
  }, [roomState, loadRoomInfo]);

  // 입장 정보가 준비되면 저장된 토큰으로 WebSocket JOIN 한다.
  useEffect(() => {
    if (roomState !== 'ready' || joinStartedRef.current) return;
    const accessToken = getAccessToken();
    if (!accessToken) return;
    joinStartedRef.current = true;
    join(meetingId, accessToken);
  }, [roomState, meetingId, join]);

  // 경과 시간: 서버 시작 시각(#57 startedAt) 기준. 없으면 내 입장 시각 기준.
  useEffect(() => {
    if (phase !== 'joined') return undefined;
    const startedAtMs = roomInfo?.startedAt ? Date.parse(roomInfo.startedAt) : null;
    const serverOffsetMs =
      roomInfo?.serverTime && startedAtMs
        ? Date.parse(roomInfo.serverTime) - Date.now()
        : 0;
    const baseMs = startedAtMs ? startedAtMs - serverOffsetMs : joinedAt;
    if (!baseMs) return undefined;
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - baseMs) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [phase, joinedAt, roomInfo]);

  // 새 채팅이 오면 목록 맨 아래로 따라간다.
  useEffect(() => {
    const list = chatListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chatMessages]);

  // 참석자 목록 팝오버: 바깥을 누르거나 Esc를 누르면 닫는다.
  // 입장 상태가 아니면 배지 자체가 렌더링되지 않으므로 열린 상태도 함께 숨는다.
  const participantListVisible = participantListOpen && phase === 'joined';

  useEffect(() => {
    if (!participantListVisible) return undefined;
    const handlePointerDown = (event) => {
      if (!participantWrapRef.current?.contains(event.target)) {
        setParticipantListOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setParticipantListOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [participantListVisible]);

  const formatDuration = (totalSeconds) =>
    [totalSeconds / 3600, (totalSeconds / 60) % 60, totalSeconds % 60]
      .map((value) => String(Math.floor(value)).padStart(2, '0'))
      .join(':');
  const elapsedLabel = formatDuration(elapsed);

  const isHost = role === 'HOST' || (role == null && roomInfo?.role === 'HOST');
  const hostName =
    participants.find((p) => p.role === 'HOST')?.name ?? roomInfo?.organizer;
  // 참석자 목록은 주최자를 맨 위에 둔다 (서버 PARTICIPANTS 실시간 목록).
  const sortedParticipants = [...participants].sort(
    (a, b) => Number(b.role === 'HOST') - Number(a.role === 'HOST'),
  );
  const hostMuted = isHost
    ? muted
    : remoteMediaState != null && !remoteMediaState.micEnabled;
  // 주최자 끊김 유예 중이거나, 유예 중에 입장해 참여자 목록에 주최자가 없는 경우
  const hostWaiting =
    phase === 'joined' &&
    !isHost &&
    (hostDisconnected ||
      (participants.length > 0 && !participants.some((p) => p.role === 'HOST')));

  const recordingActive =
    recorderStatus === RECORDER_STATUS.RECORDING ||
    recorderStatus === RECORDER_STATUS.STARTING ||
    recorderStatus === RECORDER_STATUS.STOPPING;
  // 참석자 REC 표시는 BE가 녹음 상태를 실어 보낼 때만 켜진다.
  // 현재 BE 계약(MEDIA_STATE·입장 조회)에는 녹음 상태가 없어 참석자 화면에는 뜨지 않는다.
  const remoteRecording =
    !isHost &&
    phase === 'joined' &&
    Boolean(
      remoteMediaState?.recordingEnabled ||
        roomInfo?.mediaState?.recordingEnabled,
    );

  // 녹음 오류(마이크 권한·연결 끊김 등)는 채팅창 시스템 메시지로 알린다.
  useEffect(() => {
    if (recorderError && recorderErrorRef.current !== recorderError) {
      recorderErrorRef.current = recorderError;
      notify(recorderError);
    }
    if (!recorderError) recorderErrorRef.current = null;
  }, [recorderError, notify]);

  // 회의가 끝나면(주최자 종료·BROADCAST_ENDED·연결 종료) 녹음 전송도 멈춘다.
  // 녹음 소켓을 닫아야 서버가 파일을 닫고 ended_at을 기록한다.
  useEffect(() => {
    if (phase === 'ended' && recorderStatus === RECORDER_STATUS.RECORDING) {
      stopRecording();
    }
  }, [phase, recorderStatus, stopRecording]);

  const prevRecorderStatusRef = useRef(RECORDER_STATUS.IDLE);
  useEffect(() => {
    const prev = prevRecorderStatusRef.current;
    prevRecorderStatusRef.current = recorderStatus;
    if (
      prev === RECORDER_STATUS.STARTING &&
      recorderStatus === RECORDER_STATUS.RECORDING
    ) {
      notify('녹음을 시작했어요. 회의 종료 시 같이 종료돼요.');
    }
  }, [recorderStatus, notify]);

  // 녹음은 시작만 버튼으로 받고, 종료는 회의 종료 때 함께 처리한다.
  const handleStartRecording = () => {
    if (
      recorderStatus === RECORDER_STATUS.IDLE ||
      recorderStatus === RECORDER_STATUS.ERROR
    ) {
      startRecording();
    }
  };


  // 회의 중 다른 화면으로 이동하면 확인 팝업을 띄운다.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      phase === 'joined' &&
      !allowLeaveRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  const handleConfirmLeave = async () => {
    allowLeaveRef.current = true;
    if (isHost) {
      await handleEndMeeting();
    } else {
      leave();
    }
    blocker.proceed?.();
  };

  useEffect(() => {
    if (phase !== 'joined') return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [phase]);

  const handleLeave = () => {
    allowLeaveRef.current = true;
    leave();
    navigate('/');
  };

  const handleEndMeeting = async () => {
    allowLeaveRef.current = true;
    setEnding(true);
    try {
      // 마지막 녹음 조각까지 보내고 녹음 소켓을 닫은 뒤 회의를 종료한다.
      // (BE #134 회의 종료 시 녹음 종료 연결과 겹쳐도, 먼저 닫힌 녹음은 그대로 마무리된다.)
      if (recorderStatus === RECORDER_STATUS.RECORDING) {
        await stopRecording();
      }
      await endLiveMeeting(meetingId);
      setEndConfirmOpen(false);
      leave();
    } catch {
      notify('회의를 종료하지 못했어요. 다시 시도해 주세요.');
      setEndConfirmOpen(false);
    } finally {
      setEnding(false);
    }
  };

  const chatTooLong = chatInput.trim().length > CHAT_MAX_LENGTH;
  const formatChatTime = (createdAt) => {
    const parsed = createdAt ? new Date(createdAt) : null;
    if (!parsed || Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  };

  const handleChatSubmit = (event) => {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    if (text.length > CHAT_MAX_LENGTH) {
      setChatInputError(`채팅은 ${CHAT_MAX_LENGTH}자까지 보낼 수 있어요.`);
      return;
    }
    // 서버가 발신자 포함 전원에게 MESSAGE를 보내므로, 성공 시 입력만 비운다.
    if (!sendChat(text)) {
      setChatInputError('채팅을 보내지 못했어요. 연결 상태를 확인해 주세요.');
      return;
    }
    setChatInputError(null);
    setChatInput('');
  };

  if (roomState === 'loading' || roomState === 'waiting' || roomState === 'denied' || roomState === 'error') {
    return (
      <div className={styles.centerState}>
        <EmptyState
          title={
            roomState === 'loading'
              ? '입장 정보를 불러오고 있어요'
              : roomState === 'waiting'
                ? '주최자가 아직 입장하지 않았어요'
                : '회의에 입장할 수 없어요'
          }
          description={
            roomState === 'waiting'
              ? '주최자가 회의를 시작하면 자동으로 입장해요.'
              : (roomError ?? undefined)
          }
          action={
            roomState === 'waiting' ? (
              <Button variant="secondary" size="md" onClick={loadRoomInfo}>
                다시 확인
              </Button>
            ) : roomState === 'error' ? (
              <Button variant="secondary" size="md" onClick={loadRoomInfo}>
                다시 시도
              </Button>
            ) : roomState === 'denied' ? (
              <Button variant="secondary" size="md" onClick={() => navigate('/')}>
                홈으로 돌아가기
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <section className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>{roomInfo?.title || '실시간 회의'}</h1>
          {phase === 'joined' && <MeetingStatusBadge status="live" />}
          {phase === 'joined' && isHost && recordingActive && (
            <span className={styles.recBadge} role="status" aria-label="녹음 중">
              <span className={styles.recDot} aria-hidden="true" />
              {recorderStatus === RECORDER_STATUS.STARTING
                ? 'REC 준비 중'
                : `REC ${formatDuration(recorderElapsed)}`}
            </span>
          )}
          {remoteRecording && (
            <span className={styles.recBadge} role="status" aria-label="녹음 중">
              <span className={styles.recDot} aria-hidden="true" />
              녹음 중
            </span>
          )}
          <RoleBadge role={isHost ? 'host' : 'attendee'} />
          <span className={styles.headerSpacer} />
          {phase === 'joined' && !isHost && (
            <Button variant="secondary" size="md" onClick={handleLeave}>
              회의 나가기
            </Button>
          )}
        </header>

        <section className={styles.stage} aria-label="화면 송출 영역">
          <video
            ref={videoRef}
            className={styles.video}
            autoPlay
            playsInline
            muted={isHost}
          />
          {phase === 'joined' && (
            <>
              <span className={styles.hostBadge}>
                <Icon name="screen_share" size={16} />
                {hostName ? `${hostName} · 주최자` : '주최자 화면'}
                {hostMuted && <Icon name="mic_off" size={16} />}
              </span>
              <span className={styles.stageTime}>{elapsedLabel}</span>
              {/* 주최자 칩·참석자 수는 헤더가 아니라 송출 화면 왼쪽 아래에 둔다 */}
              <ul className={styles.badges} aria-label="주최자 및 참석자 수">
                {(roomInfo?.organizer || hostName) && (
                  <li>
                    <AttendeeChip name={roomInfo?.organizer || hostName} isHost />
                  </li>
                )}
                {typeof roomInfo?.attendeeCount === 'number' && (
                  <li className={styles.countWrap} ref={participantWrapRef}>
                    <button
                      type="button"
                      className={styles.countPill}
                      aria-expanded={participantListVisible}
                      aria-controls={participantListId}
                      onClick={() => setParticipantListOpen((open) => !open)}
                    >
                      <Icon name="group" size={16} />
                      {`참석자 ${roomInfo.attendeeCount}명`}
                      <span
                        className={
                          participantListVisible ? styles.chevronOpen : styles.chevron
                        }
                      >
                        <Icon name="expand_more" size={16} />
                      </span>
                    </button>
                    {participantListVisible && (
                      <div
                        className={styles.participantPopover}
                        id={participantListId}
                        role="region"
                        aria-label="참석자 목록"
                      >
                        {sortedParticipants.length > 0 ? (
                          <ul className={styles.participantList}>
                            {sortedParticipants.map((participant) => (
                              <li
                                key={
                                  participant.peerId ??
                                  `${participant.name}-${participant.role}`
                                }
                                className={styles.participantRow}
                              >
                                <Avatar name={participant.name || '참여자'} size={24} />
                                <span className={styles.participantName}>
                                  {participant.name || '참여자'}
                                </span>
                                <span
                                  className={
                                    participant.role === 'HOST'
                                      ? styles.participantHost
                                      : styles.participantRole
                                  }
                                >
                                  {participant.role === 'HOST' ? '주최자' : '참석자'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className={styles.participantEmpty}>
                            참석자 정보를 불러오고 있어요.
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                )}
              </ul>
            </>
          )}
          {phase === 'joined' && !sharing && !hasRemoteStream && (
            <div className={styles.stagePlaceholder}>
              <Logo size="md" tone="onDark" />
              <p>
                {isHost
                  ? '화면 송출 중단 중'
                  : hostWaiting
                    ? '주최자 연결이 끊겼어요. 30초 안에 재접속하면 자동으로 이어져요.'
                    : remoteMediaState && !remoteMediaState.screenEnabled
                      ? '주최자가 화면 송출을 중단했어요.'
                      : '주최자의 송출을 기다리고 있어요.'}
              </p>
            </div>
          )}
          {phase === 'connecting' && (
            <div className={styles.stagePlaceholder}>
              <p>회의에 연결하고 있어요…</p>
            </div>
          )}
          {phase === 'ended' && (
            <div className={styles.stagePlaceholder}>
              <p>회의가 종료됐어요.</p>
              <Link className={styles.homeLink} to="/">
                홈으로 돌아가기
              </Link>
            </div>
          )}
          {error && phase === 'idle' && (
            <div className={styles.stagePlaceholder}>
              <p role="alert">{error}</p>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  joinStartedRef.current = false;
                  loadRoomInfo();
                }}
              >
                다시 입장
              </Button>
            </div>
          )}
        </section>

        {phase === 'joined' && isHost && (
          <div className={styles.controls}>
            <Button
              variant={muted ? 'secondary' : 'danger'}
              size="lg"
              icon={muted ? 'mic_off' : 'mic'}
              onClick={toggleMute}
              disabled={!sharing}
            >
              {muted ? '음소거 해제' : '음소거'}
            </Button>
            {sharing ? (
              <Button
                variant="danger"
                size="lg"
                icon="stop_screen_share"
                onClick={stopSharing}
              >
                송출 중지
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                icon="screen_share"
                onClick={startSharing}
              >
                화면 송출 재개
              </Button>
            )}
            <Button
              variant="danger"
              size="lg"
              icon="call_end"
              onClick={() => setEndConfirmOpen(true)}
            >
              회의 종료
            </Button>
            {/* 녹음 시작 후에는 버튼을 숨긴다. 녹음 상태는 헤더 REC 배지와
                경과 시간으로 표시하고, 종료는 회의 종료 때 함께 처리한다.
                시작에 실패하면(ERROR) 버튼이 다시 나타나 재시도할 수 있다. */}
            {(recorderStatus === RECORDER_STATUS.IDLE ||
              recorderStatus === RECORDER_STATUS.ERROR) && (
              <Button
                variant="secondary"
                size="lg"
                icon="radio_button_checked"
                onClick={handleStartRecording}
              >
                녹음 시작
              </Button>
            )}
          </div>
        )}
      </section>

      <aside className={styles.chatPanel} aria-label="실시간 채팅">
        <div className={styles.chatHeader}>
          <h2 className={styles.chatTitle}>실시간 채팅</h2>
          <CountBadge count={chatMessages.filter((m) => m.kind !== 'system').length} tone="neutral" label="채팅 메시지 수" />
        </div>
        {(chatInputError || chatTooLong) && (
          <p className={styles.chatHint} role="alert">
            {chatInputError ??
              `채팅은 ${CHAT_MAX_LENGTH}자까지 보낼 수 있어요. (${chatInput.trim().length}자)`}
          </p>
        )}
        <ul className={styles.chatList} ref={chatListRef}>
          {chatMessages.map((message) =>
            message.kind === 'system' ? (
              <li key={message.key} className={styles.chatSystem}>
                {message.content}
              </li>
            ) : (
              <li key={message.key}>
                <ChatMessage
                  name={message.senderName}
                  time={formatChatTime(message.createdAt)}
                  dateTime={message.createdAt ?? undefined}
                >
                  {message.content}
                </ChatMessage>
              </li>
            ),
          )}
          {chatMessages.length === 0 && (
            <li className={styles.chatEmpty}>아직 메시지가 없어요.</li>
          )}
        </ul>
        <form className={styles.chatForm} onSubmit={handleChatSubmit}>
          <input
            className={styles.chatInput}
            value={chatInput}
            onChange={(event) => {
              setChatInput(event.target.value);
              setChatInputError(null);
            }}
            placeholder="메시지 입력"
            aria-label="채팅 메시지"
            disabled={phase !== 'joined'}
          />
          <IconButton
            icon="send"
            label="전송"
            variant="primary"
            size="md"
            disabled={phase !== 'joined' || !chatInput.trim() || chatTooLong}
            onClick={handleChatSubmit}
          />
        </form>
      </aside>

      <ConfirmDialog
        open={endConfirmOpen}
        onClose={() => setEndConfirmOpen(false)}
        onConfirm={handleEndMeeting}
        title="회의를 종료할까요?"
        description="종료하면 참석자 전원의 연결이 닫히고 다시 입장할 수 없어요."
        confirmLabel={ending ? '종료 중…' : '회의 종료'}
        cancelLabel="취소"
        tone="primary"
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        onConfirm={handleConfirmLeave}
        title={isHost ? '회의를 종료하시겠습니까?' : '회의에서 나가시겠습니까?'}
        description={
          isHost
            ? '다른 화면으로 이동하면 회의가 종료되고 참석자 전원의 연결이 닫혀요.'
            : '다른 화면으로 이동하면 회의에서 나가게 돼요.'
        }
        confirmLabel={isHost ? '회의 종료' : '나가기'}
        cancelLabel="취소"
        tone="primary"
      />
    </div>
  );
}

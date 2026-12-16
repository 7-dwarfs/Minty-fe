// Minty-be broadcast 패키지(F-003-003, PR #80, #97)의 실제 계약을 따르는 시그널링 클라이언트.
//
// WebSocket 경로: WebsocketConfig가 "/ws"에 등록 (허용 오리진 http://localhost:5173)
// 공통 envelope: WebsocketEnvelope { domain, type, requestId, payload }
// domain: BroadcastWebsocketHandler.getDomain() === "BROADCAST"
// type: SignalMsgTypeForBroadcast
//   클라이언트 → 서버: JOIN, LEAVE, OFFER, ANSWER, ICE, MEDIA_STATE(호스트)
//   서버 → 클라이언트: JOINED, PEER_JOINED, PEER_LEFT, PARTICIPANTS,
//                      MEDIA_STATE, BROADCAST_ENDED, ERROR
// payload DTO:
//   JOIN   BroadcastJoinRequest  { meetingId: long, accessToken: string }
//          역할은 서버가 회의 호스트/참석자 여부로 결정해 JOINED.role로 알려준다.
//          토큰이 없거나 권한이 없으면 ERROR(BROADCAST_TOKEN_REQUIRED 등).
//   MEDIA_STATE 요청 BroadcastMediaStateRequestDTO { meetingId, micEnabled, screenEnabled }
//   MEDIA_STATE 응답 BroadcastMediaStateResponseDTO { meetingId, micEnabled, screenEnabled }
//          시청자는 입장 직후 현재 상태를 한 번 받고, 이후 호스트 변경마다 받는다.
//   PARTICIPANTS BroadcastParticipantsResponseDTO
//          { meetingId, count, participants: [{ peerId, name, role }] }
//          입장/퇴장 때마다 방 전체에 전송된다.
//   LEAVE  BroadcastLeaveRequest { meetingId: long }
//   OFFER/ANSWER/ICE SignalRequest { meetingId, targetPeerId, signal: JsonNode }
//   JOINED BroadcastJoinResponse { meetingId, peerId, hostPeerId, role }
//   PEER_JOINED/PEER_LEFT PeerEventResponse { meetingId, peerId, role }
//          PEER_JOINED는 호스트에게만, PEER_LEFT는 호스트에게 시청자 퇴장을,
//          시청자에게는 주최자 연결 끊김(유예 시작, role=HOST)을 알린다 (#58).
//          주최자가 유예 중 복귀하면 시청자는 PARTICIPANTS에 HOST가 다시
//          나타나는 것으로 복귀를 알 수 있다.
//   BROADCAST_ENDED BroadcastEndedResponse { meetingId }
//   ERROR  BroadcastErrorResponse { meetingId, code, message }
//   시그널 수신 SignalResponse { meetingId, sourcesPeerId, signal }
// 방향 규칙(BroadcastService.isAllowedSignalDirection):
//   OFFER 호스트→시청자, ANSWER 시청자→호스트, ICE 양방향
//
// 채팅(F-003-004, BE #26)은 같은 WebSocket에 domain "CHAT"으로 얹는다.
//   클라이언트 → 서버: SEND { meetingId, content }
//   서버 → 전원(발신자 포함): MESSAGE { meetingId, senderName, content, createdAt }
//   빈 값/공백/1000자 초과는 서버가 조용히 무시하므로 FE가 전송 전에 막는다.
//   이력 조회는 GET /api/meetings/{meetingId}/chat (liveMeetingApi.js).
//
// signal(JsonNode) 내부 형식은 백엔드가 해석하지 않으므로 프론트끼리 정한다:
//   { kind: "sdp", description: RTCSessionDescriptionInit }
//   { kind: "ice", candidate: RTCIceCandidateInit }

const DOMAIN = 'BROADCAST'
const CHAT_DOMAIN = 'CHAT'

// 기본은 같은 오리진의 /ws (vite.config.js 프록시가 BE로 넘긴다).
// BE 허용 오리진은 http://localhost:5173이라 개발 서버 주소로 접속해야 한다.
export const DEFAULT_WS_URL =
  import.meta.env.VITE_WS_URL ??
  `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`

export function createSignalingClient({ url = DEFAULT_WS_URL, onMessage, onChatMessage, onClose, onError }) {
  const socket = new WebSocket(url)

  socket.addEventListener('message', (event) => {
    let envelope
    try {
      envelope = JSON.parse(event.data)
    } catch {
      return
    }
    if (envelope.domain === CHAT_DOMAIN) {
      onChatMessage?.(envelope.type, envelope.payload ?? {}, envelope.requestId ?? null)
      return
    }
    if (envelope.domain !== DOMAIN) return
    onMessage(envelope.type, envelope.payload ?? {}, envelope.requestId ?? null)
  })
  socket.addEventListener('close', () => onClose?.())
  socket.addEventListener('error', () => onError?.())

  function send(type, payload, domain = DOMAIN) {
    if (socket.readyState !== WebSocket.OPEN) return false
    socket.send(
      JSON.stringify({
        domain,
        type,
        requestId: crypto.randomUUID(),
        payload,
      }),
    )
    return true
  }

  return {
    whenOpen: () =>
      new Promise((resolve, reject) => {
        if (socket.readyState === WebSocket.OPEN) resolve()
        else if (socket.readyState !== WebSocket.CONNECTING) reject(new Error('closed'))
        else {
          socket.addEventListener('open', resolve, { once: true })
          socket.addEventListener('error', reject, { once: true })
        }
      }),
    join: (meetingId, accessToken) => send('JOIN', { meetingId, accessToken }),
    mediaState: (meetingId, micEnabled, screenEnabled) =>
      send('MEDIA_STATE', { meetingId, micEnabled, screenEnabled }),
    leave: (meetingId) => send('LEAVE', { meetingId }),
    signal: (type, meetingId, targetPeerId, signal) =>
      send(type, { meetingId, targetPeerId, signal }),
    // 채팅 전송. 서버가 발신자 포함 전원에게 MESSAGE로 되돌려주므로 로컬 에코는 하지 않는다.
    sendChat: (meetingId, content) => send('SEND', { meetingId, content }, CHAT_DOMAIN),
    close: () => socket.close(),
    get isOpen() {
      return socket.readyState === WebSocket.OPEN
    },
  }
}

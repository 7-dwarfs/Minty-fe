import { useCallback, useEffect, useRef, useState } from 'react'
import { createSignalingClient } from '../live/signaling.js'
import { getChatHistory, normalizeChatMessage } from '../api/liveMeetingApi.js'

// BE 채팅 검증과 같은 상한. 넘으면 서버가 조용히 무시하므로 FE가 먼저 막는다.
export const CHAT_MAX_LENGTH = 1000

// 실시간 회의(F-003-003) 상태와 WebRTC 연결을 관리하는 훅.
// 백엔드 계약은 signaling.js 주석 참고 (PR #97: JOIN 토큰 인증·서버 역할 결정,
// PARTICIPANTS 이름 목록, MEDIA_STATE 송출 상태 공유).
// 채팅(F-003-004)은 같은 소켓의 CHAT 도메인 + 이력 조회 API로 연동한다.
export function useLiveMeeting() {
  const [phase, setPhase] = useState('idle') // idle | connecting | joined | ended
  const [error, setError] = useState(null)
  const [role, setRole] = useState(null)
  const [myPeerId, setMyPeerId] = useState(null)
  const [participants, setParticipants] = useState([]) // { peerId, name, role } (서버 PARTICIPANTS)
  const [muted, setMuted] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [hasRemoteStream, setHasRemoteStream] = useState(false)
  // 호스트 송출 상태 (서버 MEDIA_STATE). 시청자 화면 표시용, 호스트는 자기 상태와 동기화된다.
  const [remoteMediaState, setRemoteMediaState] = useState(null) // { micEnabled, screenEnabled }
  // 주최자 연결이 끊겨 BE 유예(30초) 중인지. 시청자 화면 대기 표시에 쓴다.
  const [hostDisconnected, setHostDisconnected] = useState(false)
  const [joinedAt, setJoinedAt] = useState(null)
  // { key, kind?: 'system', senderName, content, createdAt } — 로그성 안내는 kind 'system'으로 섞인다
  const [chatMessages, setChatMessages] = useState([])

  const clientRef = useRef(null)
  const meetingIdRef = useRef(null)
  const roleRef = useRef(null)
  const peerConnectionsRef = useRef(new Map()) // peerId -> RTCPeerConnection
  const pendingIceRef = useRef(new Map()) // peerId -> RTCIceCandidateInit[]
  const participantsRef = useRef([]) // participants 상태의 동기 사본 (콜백에서 읽기용)
  const pendingOfferRef = useRef(new Set()) // 협상 중이라 미뤄둔 재협상 대상 peerId
  const hostDisconnectedRef = useRef(false) // hostDisconnected 상태의 동기 사본
  const localStreamRef = useRef(null)
  const chatKeysRef = useRef(new Set()) // 이력/실시간 중복 제거용
  const videoRef = useRef(null)

  // 로그성 안내(입장·퇴장·마이크 권한 등)는 화면 아래 따로 띄우지 않고
  // 채팅 목록 안 시스템 메시지로 넣는다. 시각순 정렬이라 채팅과 섞여도 순서가 유지된다.
  const notify = useCallback((text) => {
    const entry = {
      key: `system-${crypto.randomUUID()}`,
      kind: 'system',
      content: text,
      createdAt: new Date().toISOString(),
    }
    setChatMessages((prev) =>
      [...prev, entry].sort((a, b) => {
        const at = Date.parse(a.createdAt)
        const bt = Date.parse(b.createdAt)
        return Number.isNaN(at) || Number.isNaN(bt) ? 0 : at - bt
      }),
    )
  }, [])

  const sendMediaState = useCallback((micEnabled, screenEnabled) => {
    if (roleRef.current !== 'HOST' || meetingIdRef.current == null) return
    clientRef.current?.mediaState(meetingIdRef.current, micEnabled, screenEnabled)
  }, [])

  const attachStream = useCallback(
    (stream) => {
      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      if (!stream) return
      // 시청자는 소리 있는 자동재생이 막힐 수 있어, 막히면 음소거로라도 재생한다
      video.play?.().catch(() => {
        video.muted = true
        video.play?.().catch(() => {})
        notify('브라우저가 소리 자동재생을 막아 음소거로 재생해요.')
      })
    },
    [notify],
  )

  const closePeerConnection = useCallback((peerId) => {
    const pc = peerConnectionsRef.current.get(peerId)
    if (pc) {
      pc.close()
      peerConnectionsRef.current.delete(peerId)
    }
    pendingIceRef.current.delete(peerId)
  }, [])

  const createPeerConnection = useCallback(
    (peerId) => {
      let pc = peerConnectionsRef.current.get(peerId)
      if (pc) return pc
      pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      })
      peerConnectionsRef.current.set(peerId, pc)
      pc.addEventListener('icecandidate', (event) => {
        if (event.candidate) {
          clientRef.current?.signal('ICE', meetingIdRef.current, peerId, {
            kind: 'ice',
            candidate: event.candidate.toJSON(),
          })
        }
      })
      pc.addEventListener('track', (event) => {
        const [stream] = event.streams
        if (stream) {
          attachStream(stream)
          setHasRemoteStream(true)
        }
        // 호스트가 송출을 중지하면 트랙이 mute/ended 되어 대기 화면으로 돌아간다
        const onGone = () => setHasRemoteStream(false)
        event.track.addEventListener('mute', onGone)
        event.track.addEventListener('ended', onGone)
        event.track.addEventListener('unmute', () => setHasRemoteStream(true))
      })
      return pc
    },
    [attachStream],
  )

  // 호스트: 시청자에게 OFFER 전송 (방향 규칙상 OFFER는 호스트만 보낸다).
  // 협상이 진행 중이면 ANSWER를 받은 뒤 다시 보내도록 미뤄둔다.
  // (입장과 송출 시작이 겹치거나 StrictMode에서 콜백이 겹쳐도 OFFER가 중복되지 않게)
  const sendOffer = useCallback(
    async (viewerPeerId) => {
      const pc = createPeerConnection(viewerPeerId)
      if (pc.signalingState !== 'stable') {
        pendingOfferRef.current.add(viewerPeerId)
        return
      }
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      clientRef.current?.signal('OFFER', meetingIdRef.current, viewerPeerId, {
        kind: 'sdp',
        description: pc.localDescription.toJSON(),
      })
    },
    [createPeerConnection],
  )

  const offerToViewer = useCallback(
    async (viewerPeerId) => {
      const stream = localStreamRef.current
      if (!stream) return // 송출 시작 전이면 시작 시점에 다시 호출된다
      const pc = createPeerConnection(viewerPeerId)
      const sentTrackIds = new Set(
        pc.getSenders().map((sender) => sender.track?.id).filter(Boolean),
      )
      for (const track of stream.getTracks()) {
        if (!sentTrackIds.has(track.id)) pc.addTrack(track, stream)
      }
      await sendOffer(viewerPeerId)
    },
    [createPeerConnection, sendOffer],
  )

  const handleSignal = useCallback(
    async (type, payload) => {
      const sourcePeerId = payload.sourcesPeerId
      const signal = payload.signal ?? {}
      if (!sourcePeerId) return

      if (type === 'OFFER' && signal.kind === 'sdp') {
        // 시청자: OFFER 수신 → ANSWER 전송
        const pc = createPeerConnection(sourcePeerId)
        await pc.setRemoteDescription(signal.description)
        for (const candidate of pendingIceRef.current.get(sourcePeerId) ?? []) {
          await pc.addIceCandidate(candidate).catch(() => {})
        }
        pendingIceRef.current.delete(sourcePeerId)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        clientRef.current?.signal('ANSWER', meetingIdRef.current, sourcePeerId, {
          kind: 'sdp',
          description: pc.localDescription.toJSON(),
        })
      } else if (type === 'ANSWER' && signal.kind === 'sdp') {
        const pc = peerConnectionsRef.current.get(sourcePeerId)
        if (pc) {
          await pc.setRemoteDescription(signal.description)
          for (const candidate of pendingIceRef.current.get(sourcePeerId) ?? []) {
            await pc.addIceCandidate(candidate).catch(() => {})
          }
          pendingIceRef.current.delete(sourcePeerId)
          if (pendingOfferRef.current.delete(sourcePeerId)) {
            // 송출 중이면 새 트랙까지 실어 보내고, 중지 상태면 제거만 반영해 보낸다
            if (localStreamRef.current) await offerToViewer(sourcePeerId)
            else await sendOffer(sourcePeerId)
          }
        }
      } else if (type === 'ICE' && signal.kind === 'ice') {
        const pc = peerConnectionsRef.current.get(sourcePeerId)
        if (pc?.remoteDescription) {
          await pc.addIceCandidate(signal.candidate).catch(() => {})
        } else {
          const queue = pendingIceRef.current.get(sourcePeerId) ?? []
          queue.push(signal.candidate)
          pendingIceRef.current.set(sourcePeerId, queue)
        }
      }
    },
    [createPeerConnection, offerToViewer, sendOffer],
  )

  const teardown = useCallback(() => {
    for (const peerId of [...peerConnectionsRef.current.keys()]) {
      closePeerConnection(peerId)
    }
    localStreamRef.current?.getTracks().forEach((track) => track.stop())
    localStreamRef.current = null
    setSharing(false)
    setHasRemoteStream(false)
    setRemoteMediaState(null)
    hostDisconnectedRef.current = false
    setHostDisconnected(false)
    attachStream(null)
  }, [attachStream, closePeerConnection])

  const updateParticipants = useCallback((next) => {
    participantsRef.current =
      typeof next === 'function' ? next(participantsRef.current) : next
    setParticipants(participantsRef.current)
  }, [])

  // 이력과 실시간 MESSAGE가 겹쳐도 한 번만 보이게 키로 중복을 거르고, 시각순으로 둔다.
  const appendChatMessages = useCallback((incoming) => {
    const fresh = incoming.filter((m) => m && !chatKeysRef.current.has(m.key))
    if (fresh.length === 0) return
    fresh.forEach((m) => chatKeysRef.current.add(m.key))
    setChatMessages((prev) =>
      [...prev, ...fresh].sort((a, b) => {
        const at = Date.parse(a.createdAt)
        const bt = Date.parse(b.createdAt)
        return Number.isNaN(at) || Number.isNaN(bt) ? 0 : at - bt
      }),
    )
  }, [])

  const handleChatMessage = useCallback(
    (type, payload) => {
      if (type === 'MESSAGE') {
        // 다른 회의 메시지가 섞여 오면 버린다 (meetingId가 있을 때만 판단).
        if (payload.meetingId != null && payload.meetingId !== meetingIdRef.current) return
        appendChatMessages([normalizeChatMessage(payload, meetingIdRef.current)])
      } else if (type === 'ERROR') {
        notify(payload.message ?? '채팅을 보내지 못했어요.')
      }
    },
    [appendChatMessages, notify],
  )

  const loadChatHistory = useCallback(() => {
    const meetingId = meetingIdRef.current
    if (meetingId == null) return
    getChatHistory(meetingId).then(
      (history) => appendChatMessages(history),
      () => notify('채팅 이력을 불러오지 못했어요.'),
    )
  }, [appendChatMessages, notify])

  const handleMessage = useCallback(
    (type, payload) => {
      switch (type) {
        case 'JOINED': {
          // 역할은 서버가 결정한다 (회의 호스트면 HOST, 초대 수락 참석자면 VIEWER)
          roleRef.current = payload.role
          setRole(payload.role)
          setMyPeerId(payload.peerId)
          hostDisconnectedRef.current = false
          setHostDisconnected(false)
          setPhase('joined')
          setJoinedAt(Date.now())
          updateParticipants(
            payload.role === 'HOST'
              ? [{ peerId: payload.peerId, role: 'HOST' }]
              : [
                  { peerId: payload.hostPeerId, role: 'HOST' },
                  { peerId: payload.peerId, role: 'VIEWER' },
                ],
          )
          notify(payload.role === 'HOST' ? '회의방을 만들었어요.' : '회의에 입장했어요.')
          loadChatHistory()
          break
        }
        case 'PEER_JOINED': {
          // 서버는 호스트에게만 이 이벤트를 보낸다
          updateParticipants((prev) =>
            prev.some((p) => p.peerId === payload.peerId)
              ? prev
              : [...prev, { peerId: payload.peerId, role: payload.role }],
          )
          notify('참석자가 입장했어요.')
          offerToViewer(payload.peerId).catch(() => {})
          break
        }
        case 'PEER_LEFT': {
          updateParticipants((prev) => prev.filter((p) => p.peerId !== payload.peerId))
          closePeerConnection(payload.peerId)
          if (payload.role === 'HOST' && roleRef.current !== 'HOST') {
            // 주최자 연결 끊김: BE가 30초 유예 중이라 방은 유지된다.
            // 마지막 프레임이 남지 않게 비우고 대기 상태로 표시한다.
            // 유예가 지나면 BROADCAST_ENDED가 와서 종료로 넘어간다.
            hostDisconnectedRef.current = true
            setHostDisconnected(true)
            setHasRemoteStream(false)
            attachStream(null)
            notify('주최자 연결이 끊겼어요. 재접속을 기다리고 있어요.')
          } else {
            notify('참석자가 나갔어요.')
          }
          break
        }
        case 'PARTICIPANTS': {
          // 입장/퇴장 때마다 서버가 이름 포함 전체 목록을 보낸다
          const next = payload.participants ?? []
          updateParticipants(next)
          // 유예 중 주최자가 복귀하면 목록에 HOST가 다시 나타난다
          if (hostDisconnectedRef.current && next.some((p) => p.role === 'HOST')) {
            hostDisconnectedRef.current = false
            setHostDisconnected(false)
            notify('주최자가 다시 연결됐어요.')
          }
          break
        }
        case 'MEDIA_STATE': {
          setRemoteMediaState({
            micEnabled: Boolean(payload.micEnabled),
            screenEnabled: Boolean(payload.screenEnabled),
            // 녹음 상태는 아직 BE MEDIA_STATE 계약에 없다(2026-12-16 main 기준).
            // BE가 recordingEnabled를 실어 보내면 참석자 화면 REC 표시가 바로 동작한다.
            recordingEnabled: Boolean(payload.recordingEnabled),
          })
          break
        }
        case 'BROADCAST_ENDED': {
          teardown()
          setPhase('ended')
          notify('호스트가 회의를 종료했어요.')
          clientRef.current?.close()
          break
        }
        case 'ERROR': {
          // BroadcastErrorResponse { meetingId, code, message }
          setError(`${payload.message ?? '입장이 거절됐어요.'} (${payload.code ?? 'ERROR'})`)
          setPhase('idle')
          clientRef.current?.close()
          break
        }
        case 'OFFER':
        case 'ANSWER':
        case 'ICE':
          handleSignal(type, payload).catch(() => {})
          break
        default:
          break
      }
    },
    [attachStream, closePeerConnection, handleSignal, loadChatHistory, notify, offerToViewer, teardown, updateParticipants],
  )

  const join = useCallback(
    async (meetingId, accessToken) => {
      setError(null)
      setChatMessages([])
      chatKeysRef.current = new Set()
      setPhase('connecting')
      meetingIdRef.current = meetingId
      roleRef.current = null
      setRole(null)
      const client = createSignalingClient({
        onMessage: handleMessage,
        onChatMessage: handleChatMessage,
        onClose: () => {
          setPhase((prev) => (prev === 'joined' || prev === 'connecting' ? 'ended' : prev))
        },
        onError: () => {
          setError('서버에 연결하지 못했어요. 백엔드가 실행 중인지 확인해 주세요.')
          setPhase('idle')
        },
      })
      clientRef.current = client
      try {
        await client.whenOpen()
        client.join(meetingId, accessToken)
      } catch {
        setError('서버에 연결하지 못했어요. 백엔드가 실행 중인지 확인해 주세요.')
        setPhase('idle')
      }
    },
    [handleChatMessage, handleMessage],
  )

  // 송출 중지: 트랙을 멈추는 것만으로는 시청자 화면에 마지막 프레임이 남으므로,
  // sender를 제거하고 재협상 OFFER를 보내 시청자도 대기 상태로 돌아가게 한다.
  // 다시 시작하면 새 트랙으로 addTrack + OFFER가 나간다.
  const stopSharing = useCallback(() => {
    if (!localStreamRef.current) return
    localStreamRef.current.getTracks().forEach((track) => track.stop())
    localStreamRef.current = null
    setSharing(false)
    setMuted(false)
    attachStream(null)
    sendMediaState(false, false)
    for (const participant of participantsRef.current) {
      if (participant.role !== 'VIEWER') continue
      const pc = peerConnectionsRef.current.get(participant.peerId)
      if (!pc) continue
      pc.getSenders().forEach((sender) => pc.removeTrack(sender))
      sendOffer(participant.peerId).catch(() => {})
    }
  }, [attachStream, sendMediaState, sendOffer])

  // 호스트 화면·음성 송출 시작/중지
  const startSharing = useCallback(async () => {
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      })
      let micTracks = []
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
        micTracks = mic.getAudioTracks()
      } catch {
        notify('마이크 권한이 없어 화면만 송출해요.')
      }
      const stream = new MediaStream([...display.getTracks(), ...micTracks])
      localStreamRef.current = stream
      attachStream(stream)
      setSharing(true)
      setMuted(false)
      sendMediaState(micTracks.length > 0, true)
      // 브라우저 공유 바에서 중지해도 마이크까지 끄고 시청자에게 알린다
      display.getVideoTracks()[0]?.addEventListener('ended', stopSharing)
      // 이미 입장해 있는 시청자들에게 OFFER (재협상 포함).
      // setState 업데이터 안에서 보내면 StrictMode에서 두 번 실행될 수 있어 ref로 읽는다.
      for (const participant of participantsRef.current) {
        if (participant.role === 'VIEWER') {
          offerToViewer(participant.peerId).catch(() => {})
        }
      }
    } catch {
      notify('화면 공유가 취소됐어요.')
    }
  }, [attachStream, notify, offerToViewer, sendMediaState, stopSharing])

  const toggleMute = useCallback(() => {
    const audioTracks = localStreamRef.current?.getAudioTracks() ?? []
    if (audioTracks.length === 0) return
    const next = !muted
    audioTracks.forEach((track) => {
      track.enabled = !next
    })
    setMuted(next)
    sendMediaState(!next, sharing)
  }, [muted, sendMediaState, sharing])

  // 채팅 전송. 성공하면 서버가 발신자 포함 전원에게 MESSAGE를 보내므로 여기서 추가하지 않는다.
  // 빈 값/공백/상한 초과/미입장/소켓 닫힘은 false를 돌려 화면이 입력을 유지하게 한다.
  const sendChat = useCallback((rawContent) => {
    const content = typeof rawContent === 'string' ? rawContent.trim() : ''
    if (!content || content.length > CHAT_MAX_LENGTH) return false
    if (meetingIdRef.current == null || !clientRef.current?.isOpen) return false
    return clientRef.current.sendChat(meetingIdRef.current, content)
  }, [])

  const leave = useCallback(() => {
    if (clientRef.current?.isOpen && meetingIdRef.current != null) {
      clientRef.current.leave(meetingIdRef.current)
    }
    teardown()
    clientRef.current?.close()
    setPhase('ended')
  }, [teardown])

  // 언마운트 시 LEAVE 전송 후 정리 (서버도 연결 종료 시 방을 정리한다)
  useEffect(
    () => () => {
      if (clientRef.current?.isOpen && meetingIdRef.current != null) {
        clientRef.current.leave(meetingIdRef.current)
      }
      teardown()
      clientRef.current?.close()
    },
    [teardown],
  )

  return {
    phase,
    error,
    role,
    myPeerId,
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
  }
}

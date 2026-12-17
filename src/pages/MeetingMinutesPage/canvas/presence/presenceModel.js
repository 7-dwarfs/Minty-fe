export const MAX_BLOCK_INDEX = 100000
export const MAX_PEERS = 50
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

export function isValidSessionId(value) {
  return typeof value === 'string' && SESSION_ID_PATTERN.test(value)
}

// 비보안 컨텍스트(LAN http)에서는 crypto.randomUUID가 없으므로 getRandomValues를 쓴다.
export function createSessionId(cryptoSource = globalThis.crypto) {
  const bytes = new Uint8Array(16)
  if (typeof cryptoSource?.getRandomValues === 'function') cryptoSource.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function buildPresencePayload({ sessionId, version, blockIndex }) {
  if (!isValidSessionId(sessionId) || !Number.isInteger(version) || version < 0) return null
  const block = Number.isInteger(blockIndex) && blockIndex >= 0 && blockIndex <= MAX_BLOCK_INDEX ? blockIndex : null
  return { sessionId, version, blockIndex: block }
}

export function textblockOrdinal(doc, startPos) {
  let ordinal = -1
  let count = 0
  doc.descendants((node, pos) => {
    if (ordinal >= 0) return false
    if (!node.isTextblock) return true
    if (pos === startPos) ordinal = count
    count += 1
    return false
  })
  return ordinal
}

export function countTextblocks(doc) {
  let count = 0
  doc.descendants((node) => {
    if (!node.isTextblock) return true
    count += 1
    return false
  })
  return count
}

export function selectionBlockIndex(state) {
  const { $head } = state.selection
  if (!$head.parent.isTextblock) return null
  const ordinal = textblockOrdinal(state.doc, $head.before())
  return ordinal >= 0 && ordinal <= MAX_BLOCK_INDEX ? ordinal : null
}

export function sanitizePeers(data) {
  if (!Array.isArray(data)) return []
  const seen = new Set()
  const peers = []
  for (const item of data) {
    if (peers.length >= MAX_PEERS) break
    if (!item || typeof item !== 'object') continue
    const { participantId, name, version, blockIndex } = item
    if (!Number.isFinite(participantId) || typeof name !== 'string') continue
    if (!Number.isInteger(version) || version < 0) continue
    if (!Number.isInteger(blockIndex) || blockIndex < 0 || blockIndex > MAX_BLOCK_INDEX) continue
    const label = name.trim().slice(0, 40)
    if (!label) continue
    const key = `${participantId}:${version}:${blockIndex}`
    if (seen.has(key)) continue
    seen.add(key)
    peers.push({ participantId, name: label, version, blockIndex })
  }
  return peers
}

function fallbackReason(peer, version, blockCount, exact) {
  if (peer.version !== version) return 'version'
  if (peer.blockIndex >= blockCount) return 'missing'
  return exact ? null : 'unsaved'
}

export function partitionPeers(peers, version, blockCount, exact = true) {
  const anchored = new Map()
  const fallback = []
  for (const peer of peers) {
    const reason = fallbackReason(peer, version, blockCount, exact)
    if (reason) {
      fallback.push({ ...peer, reason })
      continue
    }
    const list = anchored.get(peer.blockIndex) ?? []
    list.push(peer)
    anchored.set(peer.blockIndex, list)
  }
  return { anchored, fallback }
}

const COLORS = ['var(--event-mint)', 'var(--event-sky)', 'var(--event-purple)', 'var(--event-pink)', 'var(--key-orange)', 'var(--event-amber)']
export function peerColor(participantId) {
  return COLORS[Math.abs(Math.trunc(participantId)) % COLORS.length]
}

export function uniqueNames(peers) {
  return [...new Set(peers.map((peer) => peer.name))]
}

export function fallbackText(peer) {
  const ordinal = `${peer.blockIndex + 1}번째 문단`
  if (peer.reason === 'version') return `${peer.name} · 상대 화면(버전 ${peer.version}) 기준 ${ordinal}`
  if (peer.reason === 'unsaved') return `${peer.name} · 저장된 문서 기준 ${ordinal}`
  return `${peer.name} · ${ordinal}(이 화면에 없음)`
}

export function summarizePeers(peers, version, blockCount, exact = true) {
  const byName = new Map()
  for (const peer of peers) {
    const reason = fallbackReason(peer, version, blockCount, exact)
    const line = reason ? fallbackText({ ...peer, reason }) : `${peer.name} · ${peer.blockIndex + 1}번째 문단`
    const entry = byName.get(peer.name) ?? { name: peer.name, participantId: peer.participantId, lines: [] }
    entry.lines.push(line)
    byName.set(peer.name, entry)
  }
  return [...byName.values()].map(({ lines, ...rest }) => ({ ...rest, description: lines.join('\n') }))
}

export function samePeers(a, b) {
  return a.length === b.length && a.every((peer, index) => (
    peer.participantId === b[index].participantId && peer.name === b[index].name
    && peer.version === b[index].version && peer.blockIndex === b[index].blockIndex))
}

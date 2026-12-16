import { minutesDocument, sameMinutesDocument, validMinutesDocument } from './minutesDocumentMock.js'

const participants = [
  { participantId: 10, name: '홍길동', role: 'HOST', joinedAt: '2026-12-15T13:58:00' },
  { participantId: 11, name: '김철수', role: 'ATTENDEE', joinedAt: '2026-12-15T13:59:00' },
  { participantId: 12, name: '이영희', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
  { participantId: 13, name: '박민수', role: 'ATTENDEE', joinedAt: '2026-12-15T14:00:00' },
]

const meeting = {
  meetingId: 1,
  title: '주간 서비스 기획 회의',
  status: 'ENDED',
  startAt: '2026-12-15T14:00:00',
  endAt: '2026-12-15T15:00:00',
  roomName: '본사 4층 중회의실',
  location: null,
  agenda: '출시 준비 상황 공유 및 다음 주 실행 과제 확정',
  host: { participantId: 10, name: '홍길동' },
  participants,
}

const contents = [
  '오늘은 서비스 출시 준비 상황을 공유하고 다음 주 실행 과제를 정하겠습니다.',
  '회의 예약 화면의 기본 흐름을 완성했습니다. 이번 주에 사용성을 점검하겠습니다.',
  '회의록은 핵심 요약, 결정 사항, 실행 과제 순서로 제공하면 좋겠습니다.',
  '실행 과제에는 담당자와 기한을 함께 표시하겠습니다.',
  '첫 출시는 회의 예약과 AI 회의록 열람에 집중하는 것으로 정하겠습니다.',
  '사용성 점검 결과를 금요일까지 정리하겠습니다.',
  '저는 회의록 안내 문구를 검토하겠습니다. 기한은 점검 후에 정하겠습니다.',
  '결정 사항을 반영하고 다음 회의에서 진행 상황을 확인하겠습니다.',
]

// BE #86: 회의 전문은 transcripts.content 한 문자열이다. 발화별 시간·화자 필드는 없다.
const transcript = {
  status: 'DONE',
  content: contents.join('\n'),
}

const minutes = {
  status: 'COMPLETED',
  content: minutesDocument,
  version: 3,
  lastEditor: { participantId: 11, name: '김철수' },
  updatedAt: '2026-12-16T09:30:00',
  failedAt: null,
  publishedAt: null,
  publishedBy: null,
}

const emptyMinutes = {
  content: null,
  version: null, lastEditor: null, updatedAt: null, failedAt: null,
  publishedAt: null, publishedBy: null,
}

const minutesStore = new Map([
  ['1', structuredClone(minutes)],
  ['8', { ...structuredClone(minutes), version: minutes.version + 1 }],
  ['7', { ...structuredClone(minutes), version: minutes.version + 1, publishedAt: '2026-12-16T10:00:00', publishedBy: { participantId: 10, name: '홍길동' } }],
  ['9', { ...structuredClone(minutes), version: minutes.version + 1, publishedAt: '2026-12-16T10:00:00', publishedBy: { participantId: 10, name: '홍길동' } }],
])
const unfinishedMeetings = new Set(['2', '3', '4'])
const pendingHistoryStore = new Map()
const revisionStore = new Map()
const commentStore = new Map()
const seedAnchors = ['a1111111-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222222']
let hasReadConflictMeeting = false

function visitDocument(node, callback) {
  callback(node)
  node.content?.forEach((child) => visitDocument(child, callback))
}

function anchorIds(content) {
  const ids = new Set()
  visitDocument(content, (node) => node.marks?.forEach((mark) => { if (mark.type === 'comment') ids.add(mark.attrs.commentId) }))
  return ids
}

function seedPanel(id) {
  if (revisionStore.has(id) || !minutesStore.has(id)) return
  const ai = structuredClone(minutesDocument)
  ai.content[1].content[1].marks = []
  ai.content[1].content[2].text = '을 우선 제공합니다. 다음 주 안내 문구를 검토합니다.'
  const edited = structuredClone(minutesDocument)
  edited.content[1].content[1].marks.push({ type: 'comment', attrs: { commentId: seedAnchors[0] } })
  const next = structuredClone(edited)
  const nextRows = next.content[5].content
  nextRows[1].content[2].content[0].content[0].text = '12월 17일'
  nextRows[2].content[0].content[0].content[0].marks = [{ type: 'comment', attrs: { commentId: seedAnchors[1] } }]
  const person = (participant) => participant ? { participantId: participant.participantId, name: participant.name } : null
  const revision = (revisionNo, changeType, editor, content, createdAt, restoredFromRevisionNo = null) => ({ revisionNo, changeType, editor: person(editor), content, createdAt, restoredFromRevisionNo })
  revisionStore.set(id, [
    revision(1, 'AI_GENERATED', null, ai, '2026-12-04T15:05:00'),
    revision(2, 'EDIT', participants[1], edited, '2026-12-04T15:10:00'),
    revision(3, 'EDIT', participants[2], next, '2026-12-04T15:12:00'),
    revision(4, 'RESTORE', participants[0], edited, '2026-12-04T16:48:00', 2),
  ])
  const stamp = '2026-12-04T15:11:00'
  const base = { deleted: false, createdAt: stamp, updatedAt: stamp, replies: [] }
  commentStore.set(id, [
    { ...base, commentId: 101, anchorId: seedAnchors[0], quotedText: '회의 예약과 AI 회의록 열람', content: '출시 범위 안내에도 이 문구를 반영해 주세요.', author: person(participants[0]), replies: [
      { ...base, commentId: 103, anchorId: null, quotedText: null, content: '안내 문구에 반영하겠습니다.', author: person(participants[1]) },
    ] },
    { ...base, commentId: 102, anchorId: seedAnchors[1], quotedText: '회의록 안내 문구 검토', content: '검토 기한을 다음 회의에서 정하겠습니다.', author: person(participants[2]) },
  ])
  minutesStore.set(id, { ...minutesStore.get(id), content: structuredClone(edited) })
}

function checkMeeting(meetingId) {
  if (meetingId === '403') {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의의 기록을 볼 권한이 없습니다' }
  }
  if (!['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(meetingId)) {
    throw { status: 404, code: 'MEETING_NOT_FOUND', message: '회의를 찾을 수 없습니다' }
  }
}

function getViewer(meetingId) {
  const memberIndex = Number(import.meta.env?.VITE_DEV_MEMBER_ID || 1) - 1
  const person = participants[memberIndex] ?? participants[0]
  const participant = Boolean(participants[memberIndex])
  const stored = minutesStore.get(meetingId)
  const canEdit = participant && stored?.status === 'COMPLETED' && !stored.publishedAt
  return { participantId: person.participantId, name: person.name, role: person.role, participant, canEdit, canPublish: canEdit && person.role === 'HOST' }
}

const viewerMinutesView = (viewer) => ({ participantId: viewer.participantId, name: viewer.name, canEdit: viewer.canEdit, canPublish: viewer.canPublish })

function savePendingHistory(id) {
  if (!pendingHistoryStore.has(id)) return
  pendingHistoryStore.delete(id)
  const stored = minutesStore.get(id)
  const revisions = revisionStore.get(id)
  const last = revisions.at(-1)
  if (last && sameMinutesDocument(last.content, stored.content)) return
  revisions.push({ revisionNo: last.revisionNo + 1, changeType: 'EDIT', editor: stored.lastEditor, content: structuredClone(stored.content), createdAt: koreanNow(), restoredFromRevisionNo: null })
}

function koreanNow() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19)
}

function waitForMock(signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('요청이 취소되었습니다', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, 400)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

export async function getMeetingMinutesMock(meetingId, { signal } = {}) {
  await waitForMock(signal)
  const id = String(meetingId)
  checkMeeting(id)
  const viewer = getViewer(id)
  if (!viewer.participant) {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의의 기록을 볼 권한이 없습니다' }
  }
  seedPanel(id)
  const minutesView = { meeting: { ...meeting, meetingId: Number(id) }, viewer: viewerMinutesView(viewer), transcript, minutes: minutesStore.get(id) }
  // 첫 열람에만 이전 버전을 제공해 실제 동시 편집 충돌처럼 재조회로 해결한다.
  if (id === '8' && !hasReadConflictMeeting) {
    minutesView.minutes = { ...minutesStore.get(id), version: minutes.version }
    hasReadConflictMeeting = true
  }
  // 전사 없음은 null/null, 변환 중·실패는 content null, DONE은 전문 문자열이다.
  if (String(meetingId) === '2') {
    minutesView.transcript = { status: 'PROCESSING', content: null }
    minutesView.minutes = { ...emptyMinutes, status: 'PROCESSING' }
  }
  if (String(meetingId) === '3') {
    minutesView.transcript = { status: 'FAILED', content: null }
    minutesView.minutes = { ...emptyMinutes, status: 'FAILED', failedAt: '2026-12-15T15:42:00', updatedAt: '2026-12-15T15:42:00' }
  }
  if (String(meetingId) === '4') minutesView.minutes = { ...emptyMinutes, status: 'PENDING' }
  if (String(meetingId) === '5') {
    minutesView.meeting = { ...minutesView.meeting, status: 'SCHEDULED', startAt: '2026-12-25T16:30:00', endAt: '2026-12-25T17:30:00' }
    minutesView.transcript = { status: null, content: null }
    minutesView.minutes = { ...emptyMinutes, status: null }
  }
  if (String(meetingId) === '6') {
    minutesView.meeting = { ...minutesView.meeting, status: 'IN_PROGRESS' }
    minutesView.transcript = { status: null, content: null }
    minutesView.minutes = { ...emptyMinutes, status: null }
  }
  return structuredClone(minutesView)
}

const isInt = (value) => typeof value === 'number' && Number.isInteger(value) && value >= -2147483648 && value <= 2147483647

function invalidInput(message = '요청 값을 확인해 주세요') {
  throw { status: 400, code: 'INVALID_INPUT', message }
}

export async function saveMinutesContentMock(meetingId, payload) {
  await waitForMock()
  if (!isInt(payload?.baseVersion) || payload.content == null) invalidInput()
  const id = String(meetingId)
  checkMeeting(id)
  seedPanel(id)
  const viewer = getViewer(id)
  if (!viewer.participant) {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의의 기록을 고칠 권한이 없습니다' }
  }
  const stored = minutesStore.get(id)
  if (!stored && !unfinishedMeetings.has(id)) {
    throw { status: 404, code: 'MINUTES_NOT_FOUND', message: '회의록을 찾을 수 없습니다' }
  }
  if (unfinishedMeetings.has(id)) {
    throw { status: 409, code: 'MINUTES_NOT_READY', message: '회의록을 생성 중입니다' }
  }
  if (stored.publishedAt) {
    throw { status: 409, code: 'MINUTES_PUBLISHED', message: '배포된 회의록은 고칠 수 없습니다.' }
  }
  if (sameMinutesDocument(stored.content, payload.content)) {
    return structuredClone({ version: stored.version, revisionNo: revisionStore.get(id).at(-1).revisionNo, lastEditor: stored.lastEditor, updatedAt: stored.updatedAt })
  }
  if (payload.baseVersion !== stored.version) {
    throw { status: 409, code: 'MINUTES_EDIT_CONFLICT', message: '다른 사람이 먼저 회의록을 저장했습니다.' }
  }
  if (!validMinutesDocument(payload.content)) {
    throw { status: 400, code: 'INVALID_MINUTES_CONTENT', message: '회의록 문서 형식을 확인해 주세요' }
  }
  if ([...anchorIds(payload.content)].some((anchor) => !commentStore.get(id).some((comment) => comment.anchorId === anchor && !comment.deleted))) {
    throw { status: 400, code: 'INVALID_MINUTES_CONTENT', message: '알 수 없는 의견 표시입니다' }
  }
  const saved = {
    ...stored,
    content: payload.content,
    version: stored.version + 1,
    lastEditor: { participantId: viewer.participantId, name: viewer.name },
    updatedAt: koreanNow(),
  }
  if (stored.lastEditor?.participantId !== viewer.participantId) savePendingHistory(id)
  if (!pendingHistoryStore.has(id)) pendingHistoryStore.set(id, saved.updatedAt)
  minutesStore.set(id, structuredClone(saved))
  pruneComments(id, saved.content)
  return structuredClone({ version: saved.version, revisionNo: revisionStore.get(id).at(-1).revisionNo, lastEditor: saved.lastEditor, updatedAt: saved.updatedAt })
}

function panelError(status, code, message = '요청을 처리하지 못했습니다') { throw { status, code, message } }

function withoutCommentMarks(content, anchors) {
  const copy = structuredClone(content)
  visitDocument(copy, (node) => {
    if (!node.marks) return
    node.marks = node.marks.filter((mark) => mark.type !== 'comment' || !anchors.has(mark.attrs.commentId))
    if (node.marks.length === 0) delete node.marks
  })
  return copy
}

function pruneComments(id, content) {
  const present = anchorIds(content)
  commentStore.get(id).forEach((root) => {
    if (root.deleted || present.has(root.anchorId)) return
    root.deleted = true
    root.content = null
    root.replies.forEach((reply) => { reply.deleted = true; reply.content = null })
  })
}

function mineComments(id) {
  const participantId = getViewer(id).participantId
  return commentStore.get(id).filter((item) => !item.deleted).map((item) => ({ ...item, mine: item.author.participantId === participantId,
    replies: item.replies.map((reply) => ({ ...reply, mine: reply.author.participantId === participantId })) }))
}

function savePanelDocument(id, content, baseVersion, changeType, restoredFromRevisionNo = null) {
  const stored = minutesStore.get(id)
  if (baseVersion !== stored.version) panelError(409, 'MINUTES_EDIT_CONFLICT')
  const editor = getViewer(id)
  const updatedAt = koreanNow()
  savePendingHistory(id)
  pendingHistoryStore.delete(id)
  const revisionNo = revisionStore.get(id).at(-1).revisionNo + 1
  const metadata = { version: stored.version + 1, revisionNo, lastEditor: { participantId: editor.participantId, name: editor.name }, updatedAt }
  revisionStore.get(id).push({ revisionNo, changeType, editor: metadata.lastEditor, content: structuredClone(content), createdAt: updatedAt, restoredFromRevisionNo })
  minutesStore.set(id, { ...stored, ...metadata, content: structuredClone(content) })
  return metadata
}

function blockTexts(node) {
  if (node.type === 'text') return node.text
  return (node.content ?? []).map(blockTexts).join('')
}

function sectionBlocks(content) {
  const sections = new Map()
  let title = '문서'
  for (const node of content?.content ?? []) {
    if (node.type === 'heading') { title = blockTexts(node); continue }
    const items = node.type === 'paragraph' ? [node] : (node.content ?? []).map((item) => item)
    sections.set(title, [...(sections.get(title) ?? []), ...items.map(blockTexts)])
  }
  return sections
}

function summarizeChange(previous, current) {
  if (!previous) return null
  const before = sectionBlocks(previous)
  const after = sectionBlocks(current)
  const parts = []
  for (const [title, texts] of after) {
    const old = before.get(title) ?? []
    const added = texts.filter((value) => !old.includes(value)).length
    const removed = old.filter((value) => !texts.includes(value)).length
    if (added && removed) parts.push(`${title} ${Math.max(added, removed)}건 수정`)
    else if (added) parts.push(`${title} ${added}건 추가`)
    else if (removed) parts.push(`${title} ${removed}건 삭제`)
  }
  if (parts.length) return parts.join(', ')
  return JSON.stringify(previous).replace(/\{"type":"comment"[^}]*\}/g, '') === JSON.stringify(current).replace(/\{"type":"comment"[^}]*\}/g, '') ? null : '문서 내용 수정'
}

function historyItems(id, before, size) {
  const stored = minutesStore.get(id)
  const revisions = revisionStore.get(id)
  const entries = []
  let versionNo = 0
  revisions.forEach((revision, index) => {
    if (revision.changeType === 'COMMENT') return
    versionNo += 1
    entries.push({ at: revision.createdAt, rank: 1, order: revision.revisionNo, item: { kind: 'VERSION', versionNo, revisionNo: revision.revisionNo, current: null, changeType: revision.changeType, commentId: null, quotedText: null,
      actor: revision.editor, at: revision.createdAt, summary: revision.changeType === 'AI_GENERATED' ? null : summarizeChange(revisions[index - 1]?.content, revision.content) } })
  })
  const roots = commentStore.get(id)
  roots.forEach((root) => [root, ...root.replies].forEach((comment) => {
    const isRoot = comment === root
    const quoted = !comment.deleted && !root.deleted
    entries.push({ at: comment.createdAt, rank: 2, order: comment.commentId, item: { kind: isRoot ? 'COMMENT' : 'REPLY', versionNo: null, revisionNo: null, current: null, changeType: null, commentId: comment.commentId,
      quotedText: quoted ? root.quotedText : null, actor: comment.author, at: comment.createdAt, summary: null } })
  }))
  if (stored.publishedAt) entries.push({ at: stored.publishedAt, rank: 0, order: 0, item: { kind: 'PUBLISH', versionNo, revisionNo: null, current: null, changeType: null, commentId: null,
    quotedText: null, actor: stored.publishedBy, at: stored.publishedAt, summary: null } })
  entries.sort((left, right) => right.at.localeCompare(left.at) || left.rank - right.rank || right.order - left.order)
  const current = entries.find((entry) => entry.item.kind === 'VERSION')?.item.revisionNo
  let start = 0
  if (before != null) {
    const found = entries.findIndex((entry) => entry.item.kind === 'VERSION' && entry.item.revisionNo === before)
    start = found >= 0 ? found + 1 : entries.length
  }
  const items = []
  let versions = 0
  let index = start
  while (index < entries.length && versions < size) {
    const { item } = entries[index]
    index += 1
    if (item.kind === 'VERSION') { versions += 1; items.push({ ...item, current: item.revisionNo === current }) } else items.push(item)
  }
  return { items, hasMore: index < entries.length }
}

const anchorPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function validateRequest(method, path, payload) {
  const validBody = typeof payload.body === 'string' && payload.body.trim() !== '' && payload.body.length <= 2000
  if (path === 'comments' && method === 'POST') {
    if (!isInt(payload.baseVersion) || payload.content == null || typeof payload.anchorId !== 'string' || !anchorPattern.test(payload.anchorId) || !validBody) invalidInput()
  } else if (/^comments\/[^/]+\/replies$/.test(path)) {
    if (!validBody) invalidInput()
  } else if (/^revisions\/[^/]+\/restore$/.test(path) || path === 'publish') {
    if (!isInt(payload.baseVersion)) invalidInput()
  }
}

function collectQuote(document, anchorId) {
  let text = ''
  const state = { block: null, separate: false }
  function walk(node, block) {
    if (node.type === 'hardBreak' && text !== '' && state.block === block) state.separate = true
    if (node.type === 'text' && node.marks?.some((mark) => mark.type === 'comment' && mark.attrs.commentId.toLowerCase() === anchorId)) {
      if (text !== '' && (state.separate || state.block !== block)) text += ' '
      text += node.text ?? ''
      state.block = block
      state.separate = false
    }
    node.content?.forEach((child) => walk(child, node))
  }
  walk(document, document)
  return text
}

function quotedText(value) {
  if (value.length <= 500) return value
  const end = (value.charCodeAt(498) >= 0xd800 && value.charCodeAt(498) <= 0xdbff) ? 498 : 499
  return `${value.slice(0, end)}…`
}

export async function minutesPanelMock(meetingId, method, path, payload = {}, params = {}) {
  await waitForMock()
  validateRequest(method, path, payload)
  const id = String(meetingId)
  checkMeeting(id)
  seedPanel(id)
  const viewer = getViewer(id)
  if (!viewer.participant) panelError(403, 'MEETING_ACCESS_DENIED')
  if (path === 'publish' && viewer.role !== 'HOST') panelError(403, 'MINUTES_PUBLISH_FORBIDDEN')
  if (!minutesStore.has(id) && !(method !== 'GET' && unfinishedMeetings.has(id))) panelError(404, 'MINUTES_NOT_FOUND')
  if (method !== 'GET' && unfinishedMeetings.has(id)) panelError(409, 'MINUTES_NOT_READY')
  const stored = minutesStore.get(id)
  if (method !== 'GET' && stored.publishedAt) panelError(409, 'MINUTES_PUBLISHED')
  const revisions = revisionStore.get(id)
  const comments = commentStore.get(id)
  if (path === 'publish') {
    if (payload.baseVersion !== stored.version) panelError(409, 'MINUTES_EDIT_CONFLICT')
    savePendingHistory(id)
    const published = { version: stored.version + 1, publishedAt: koreanNow(), publishedBy: { participantId: viewer.participantId, name: viewer.name } }
    minutesStore.set(id, { ...stored, ...published })
    return structuredClone(published)
  }
  if (path === 'revisions' && method === 'POST') {
    const latest = revisions.at(-1).revisionNo
    if (!pendingHistoryStore.has(id) || stored.lastEditor?.participantId !== viewer.participantId) return { revisionNo: latest, historySaved: false }
    savePendingHistory(id)
    return { revisionNo: revisions.at(-1).revisionNo, historySaved: revisions.at(-1).revisionNo !== latest }
  }
  if (path === 'revisions') {
    const size = params.size ?? 30
    if (!isInt(size) || size < 1 || size > 100 || (params.before != null && (!isInt(params.before) || params.before < 1))) invalidInput()
    return structuredClone(historyItems(id, params.before ?? null, size))
  }
  if (path.startsWith('revisions/')) {
    const [, rawNo, action] = path.split('/')
    const revision = revisions.find((item) => item.revisionNo === Number(rawNo))
    if (!revision) panelError(404, 'MINUTES_REVISION_NOT_FOUND')
    if (action === 'restore') {
      const stored = minutesStore.get(id)
      if (sameMinutesDocument(stored.content, revision.content)) {
        return structuredClone({ version: stored.version, revisionNo: revisions.at(-1).revisionNo, lastEditor: stored.lastEditor, updatedAt: stored.updatedAt, content: stored.content })
      }
      const restored = withoutCommentMarks(revision.content, new Set(comments.filter((item) => item.deleted).map((item) => item.anchorId)))
      const metadata = savePanelDocument(id, restored, payload.baseVersion, 'RESTORE', revision.revisionNo)
      pruneComments(id, restored)
      return structuredClone({ ...metadata, content: restored })
    }
    if (params.compareTo != null && (!isInt(params.compareTo) || params.compareTo < 1 || params.compareTo >= revision.revisionNo)) invalidInput()
    const compareNo = params.compareTo == null ? revision.revisionNo - 1 : params.compareTo
    const compare = compareNo > 0 ? revisions.find((item) => item.revisionNo === compareNo) : null
    if (compareNo > 0 && !compare) panelError(404, 'MINUTES_REVISION_NOT_FOUND')
    return structuredClone({ revisionNo: revision.revisionNo, changeType: revision.changeType, editor: revision.editor, createdAt: revision.createdAt,
      content: revision.content, compareTo: compare ? { revisionNo: compare.revisionNo, content: compare.content } : null })
  }
  if (path === 'comments' && method === 'GET') return structuredClone(mineComments(id))
  if (path === 'comments' && method === 'POST') {
    if (comments.some((item) => item.anchorId === payload.anchorId.toLowerCase())) panelError(409, 'MINUTES_COMMENT_DUPLICATED')
    const anchorId = payload.anchorId.toLowerCase()
    if (payload.baseVersion !== minutesStore.get(id).version) panelError(409, 'MINUTES_EDIT_CONFLICT')
    const knownIds = new Set(comments.map((item) => item.anchorId))
    knownIds.add(anchorId)
    if (!validMinutesDocument(payload.content) || !anchorIds(payload.content).has(anchorId)
      || [...anchorIds(payload.content)].some((anchor) => !knownIds.has(anchor))) panelError(400, 'INVALID_MINUTES_CONTENT')
    const quote = collectQuote(payload.content, anchorId)
    const metadata = savePanelDocument(id, payload.content, payload.baseVersion, 'COMMENT')
    const comment = { commentId: Math.max(103, ...comments.flatMap((item) => [item.commentId, ...item.replies.map((reply) => reply.commentId)])) + 1,
      anchorId, quotedText: quotedText(quote), content: payload.body, author: metadata.lastEditor,
      createdAt: metadata.updatedAt, updatedAt: metadata.updatedAt, deleted: false, mine: true, replies: [] }
    comments.push(comment)
    return structuredClone({ comment, ...metadata })
  }
  const [, rawId, action] = path.split('/')
  const targetId = Number(rawId)
  const parent = comments.find((item) => item.commentId === targetId || item.replies.some((reply) => reply.commentId === targetId))
  const target = parent?.commentId === targetId ? parent : parent?.replies.find((reply) => reply.commentId === targetId)
  if (!target || target.deleted) panelError(404, 'MINUTES_COMMENT_NOT_FOUND')
  if (action && parent !== target) invalidInput()
  if (method === 'DELETE') {
    if (target.author.participantId !== viewer.participantId) panelError(403, 'MINUTES_COMMENT_FORBIDDEN')
    target.deleted = true
    target.content = null
    if (parent === target) {
      target.replies.forEach((reply) => { reply.deleted = true; reply.content = null })
      savePanelDocument(id, withoutCommentMarks(stored.content, new Set([target.anchorId])), stored.version, 'EDIT')
    }
    return null
  } else if (action === 'replies') {
    const stamp = koreanNow()
    const reply = { commentId: Math.max(103, ...comments.flatMap((item) => [item.commentId, ...item.replies.map((entry) => entry.commentId)])) + 1,
      anchorId: null, quotedText: null, content: payload.body, author: { participantId: viewer.participantId, name: viewer.name },
      createdAt: stamp, updatedAt: stamp, deleted: false, replies: [] }
    target.replies.push(reply)
    return structuredClone({ ...reply, mine: true })
  }
  return null
}

const mockPdf = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n'
  + '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n'

// 서버 PDF 내려받기(BE #51)와 같은 순서로 실패한다. 9번 회의는 배포됐지만 내보내기 권한이 없는 경우를 흉내 낸다.
// 성공 Blob은 내려받기 흐름만 확인하는 최소 PDF이고, 응답 헤더가 없으므로 파일 이름은 null이다.
export async function exportMeetingMinutesPdfMock(meetingId, { signal } = {}) {
  await waitForMock(signal)
  const id = String(meetingId)
  try {
    checkMeeting(id)
  } catch (error) {
    throw { ...error, detail: null }
  }
  // 열람처럼 참여자가 아니면 내보낼 수 없다.
  if (id === '9' || !getViewer(id).participant) {
    throw { status: 403, code: 'MEETING_ACCESS_DENIED', message: '이 회의록을 내보낼 권한이 없습니다', detail: null }
  }
  const stored = minutesStore.get(id)
  if (!stored || unfinishedMeetings.has(id) || stored.status !== 'COMPLETED' || !stored.content?.content?.length) {
    throw { status: 409, code: 'MINUTES_NOT_READY', message: '회의록이 아직 완성되지 않았습니다', detail: null }
  }
  if (!stored.publishedAt) {
    throw { status: 409, code: 'MINUTES_NOT_PUBLISHED', message: '배포된 회의록만 내보낼 수 있습니다', detail: null }
  }
  return { blob: new Blob([mockPdf], { type: 'application/pdf' }), filename: null }
}

import assert from 'node:assert/strict'
import { getSchema } from '@tiptap/core'
import { Node as PmNode } from '@tiptap/pm/model'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import { createCanvasExtensions } from '../src/features/minutes/components/canvas/canvasExtensions.js'
import bindPresence from '../src/features/minutes/components/canvas/presence/bindPresence.js'
import PresenceController from '../src/features/minutes/components/canvas/presence/PresenceController.js'
import {
  MAX_BLOCK_INDEX, buildPresencePayload, countTextblocks, createSessionId, fallbackText, isValidSessionId,
  partitionPeers, sanitizePeers, samePeers, selectionBlockIndex, summarizePeers, textblockOrdinal,
} from '../src/features/minutes/components/canvas/presence/presenceModel.js'
import { buildPresenceTag, createPresencePlugin, isExact, presenceDecorations, presencePluginKey } from '../src/features/minutes/components/canvas/presence/presencePlugin.js'

const schema = getSchema(createCanvasExtensions())
const node = (name, content, attrs = null) => schema.node(name, attrs, content)
const p = (text) => node('paragraph', text ? [schema.text(text)] : [])
const doc = node('doc', [
  node('heading', [schema.text('제목')], { level: 2 }),
  p('첫 문단'),
  node('bulletList', [node('listItem', [p('항목 1')]), node('listItem', [p('항목 2')])]),
  node('table', [node('tableRow', [node('tableCell', [p('칸 A')]), node('tableCell', [p('칸 B')])])]),
  p(''),
])
assert.equal(countTextblocks(doc), 7)
const starts = []
doc.descendants((node, pos) => { if (node.isTextblock) starts.push(pos); return !node.isTextblock })
assert.deepEqual(starts.map((pos) => textblockOrdinal(doc, pos)), [0, 1, 2, 3, 4, 5, 6])
assert.equal(textblockOrdinal(doc, 9999), -1)
const stateAt = (pos) => EditorState.create({ doc, selection: TextSelection.create(doc, pos) })
assert.equal(selectionBlockIndex(stateAt(starts[0] + 1)), 0)
assert.equal(selectionBlockIndex(stateAt(starts[3] + 2)), 3, '목록 항목')
assert.equal(selectionBlockIndex(stateAt(starts[5] + 1)), 5, '표 칸')
assert.equal(selectionBlockIndex(stateAt(starts[6] + 1)), 6, '빈 문단')

for (const id of ['a', 'Ab-9_z', 'x'.repeat(64)]) assert.ok(isValidSessionId(id), id)
for (const id of ['', 'x'.repeat(65), 'a b', '한글', 'a.b', null, 5]) assert.ok(!isValidSessionId(id), String(id))
for (let i = 0; i < 20; i += 1) assert.ok(isValidSessionId(createSessionId()))
assert.notEqual(createSessionId(), createSessionId())
assert.ok(isValidSessionId(createSessionId({})), 'getRandomValues가 없어도 만든다')
assert.deepEqual(buildPresencePayload({ sessionId: 'abc', version: 0, blockIndex: 3 }), { sessionId: 'abc', version: 0, blockIndex: 3 })
assert.deepEqual(Object.keys(buildPresencePayload({ sessionId: 'abc', version: 2, blockIndex: null })), ['sessionId', 'version', 'blockIndex'])
assert.equal(buildPresencePayload({ sessionId: 'abc', version: 2, blockIndex: null }).blockIndex, null)
assert.equal(buildPresencePayload({ sessionId: 'abc', version: 2, blockIndex: MAX_BLOCK_INDEX + 1 }).blockIndex, null)
assert.equal(buildPresencePayload({ sessionId: 'abc', version: 2, blockIndex: -1 }).blockIndex, null)
assert.equal(buildPresencePayload({ sessionId: 'abc', version: 2, blockIndex: 1.5 }).blockIndex, null)
assert.equal(buildPresencePayload({ sessionId: 'a b', version: 2, blockIndex: 1 }), null)
assert.equal(buildPresencePayload({ sessionId: 'abc', version: -1, blockIndex: 1 }), null)
assert.equal(buildPresencePayload({ sessionId: 'abc', version: undefined, blockIndex: 1 }), null)

assert.deepEqual(sanitizePeers(null), [])
assert.deepEqual(sanitizePeers({ participantId: 1 }), [])
const good = { participantId: 1, name: ' 김철수 ', version: 3, blockIndex: 2 }
assert.deepEqual(sanitizePeers([good, good, { ...good, name: '' }, { ...good, version: -1 }, { ...good, blockIndex: 1.2 }, { ...good, participantId: 'x' },
  { ...good, name: 5 }, null, { ...good, blockIndex: MAX_BLOCK_INDEX + 1 }, { ...good, participantId: 2, name: '이영희', blockIndex: 0 }]),
[{ participantId: 1, name: '김철수', version: 3, blockIndex: 2 }, { participantId: 2, name: '이영희', version: 3, blockIndex: 0 }])
assert.equal(sanitizePeers(Array.from({ length: 80 }, (_, i) => ({ ...good, participantId: i }))).length, 50)

const peers = [
  { participantId: 1, name: '가', version: 3, blockIndex: 1 },
  { participantId: 2, name: '나', version: 3, blockIndex: 1 },
  { participantId: 3, name: '다', version: 2, blockIndex: 1 },
  { participantId: 4, name: '라', version: 3, blockIndex: 40 },
]
const parts = partitionPeers(peers, 3, 7)
assert.deepEqual([...parts.anchored.keys()], [1])
assert.deepEqual(parts.anchored.get(1).map((peer) => peer.name), ['가', '나'])
assert.deepEqual(parts.fallback.map((peer) => [peer.name, peer.reason]), [['다', 'version'], ['라', 'missing']])
assert.equal(fallbackText(parts.fallback[0]), '다 · 상대 화면(버전 2) 기준 2번째 문단')
assert.equal(fallbackText(parts.fallback[1]), '라 · 41번째 문단(이 화면에 없음)')

const decorations = presenceDecorations(doc, { peers: peers.slice(0, 2), version: 3 })
const found = decorations.find()
assert.equal(found.length, 2)
const block = found.find((item) => item.type.attrs)
assert.equal(block.from, starts[1])
assert.equal(block.type.attrs.class, 'minutes-presence-block')
const widget = found.find((item) => !item.type.attrs)
assert.equal(widget.from, starts[1] + doc.nodeAt(starts[1]).nodeSize - 1)
assert.equal(presenceDecorations(doc, { peers: peers.slice(2), version: 3 }).find().length, 0)
assert.equal(presenceDecorations(doc, { peers: [], version: 3 }).find().length, 0)
const plugin = createPresencePlugin()
const withPlugin = EditorState.create({ doc, plugins: [plugin] })
assert.equal(plugin.props.decorations(withPlugin).find().length, 0)
const next = withPlugin.apply(withPlugin.tr.setMeta(presencePluginKey, { peers: peers.slice(0, 2), version: 3 }))
assert.equal(plugin.props.decorations(next).find().length, 2)
assert.ok(next.doc.eq(doc), '장식 갱신은 문서를 바꾸지 않는다')
const created = []
const fakeDocument = {
  createElement: (name) => { const el = { name, children: [], style: {}, setAttribute(key, value) { this[key] = value }, append(...items) { this.children.push(...items) } }; created.push(el); return el },
  createTextNode: (text) => text,
}
const tag = buildPresenceTag([...peers.slice(0, 2), { participantId: 5, name: '마', version: 3, blockIndex: 1 }], fakeDocument)
assert.equal(tag['aria-hidden'], 'true')
assert.equal(tag.children.length, 3, '이름 두 개와 +1')
assert.equal(tag.children[2].children.at(-1).children.at(-1), '+1')

function harness(overrides = {}) {
  const timers = []
  const sent = []
  const shown = []
  const clock = { now: 1000 }
  const pending = []
  const controller = new PresenceController({
    sessionId: 'sess-1',
    version: 0,
    getVersion: () => 4,
    send: (payload, options) => {
      sent.push({ payload, options })
      return new Promise((resolve, reject) => {
        pending.push({ resolve, reject, signal: options.signal })
        options.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'CanceledError' })))
      })
    },
    onPeers: (list) => shown.push(list),
    now: () => clock.now,
    setTimer: (callback, ms) => { const timer = { callback, ms, live: true }; timers.push(timer); return timer },
    clearTimer: (timer) => { timer.live = false },
    ...overrides,
  })
  const fire = async () => {
    const timer = timers.find((item) => item.live && item.ms !== 10000)
    assert.ok(timer, '예약된 타이머가 있어야 한다')
    timer.live = false
    await timer.callback()
  }
  const live = () => timers.filter((item) => item.live && item.ms !== 10000)
  return { controller, sent, shown, clock, pending, fire, live, timers }
}
const tick = () => new Promise((resolve) => setImmediate(resolve))

{
  const h = harness()
  h.controller.start()
  assert.equal(h.live().length, 1)
  h.controller.setBlock(2)
  const run = h.fire()
  await tick()
  assert.deepEqual(h.sent[0].payload, { sessionId: 'sess-1', version: 4, blockIndex: 2 })
  assert.equal(h.sent[0].options.keepalive, undefined)
  h.controller.setBlock(5)
  await h.fire()
  assert.equal(h.sent.length, 1, '진행 중에는 새 요청을 보내지 않는다')
  h.pending[0].resolve([{ participantId: 9, name: '박', version: 4, blockIndex: 1 }, { bad: true }])
  await run
  await tick()
  assert.deepEqual(h.shown.at(-1), [{ participantId: 9, name: '박', version: 4, blockIndex: 1 }])
  await h.fire()
  await tick()
  assert.equal(h.sent.length, 2)
  assert.equal(h.sent[1].payload.blockIndex, 5, '이동 뒤 첫 요청이 새 위치를 알린다')
  h.pending[1].resolve([])
  await tick()
  h.clock.now += 21000
  await h.fire()
  await tick()
  assert.equal(h.sent[2].payload.blockIndex, null)
  assert.equal(h.sent[2].options.keepalive, undefined)
  h.pending[2].resolve([])
  await tick()
  h.controller.setBlock(1)
  h.controller.setBlock(null)
  assert.equal(h.live().at(0).ms, 0)
  await h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, null)
  h.pending[3].resolve([])
  await tick()
  const before = h.sent.length
  h.controller.stop()
  assert.equal(h.sent.length, before, '이미 거둔 위치는 다시 철회하지 않는다')
  h.controller.start()
  h.controller.setBlock(3)
  await h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, 3)
  h.pending[4].resolve([])
  await tick()
  h.controller.stop()
  assert.deepEqual(h.shown.at(-1), [])
  assert.equal(h.live().length, 0)
  const withdrawn = h.sent.at(-1)
  assert.deepEqual(withdrawn.payload, { sessionId: 'sess-1', version: 4, blockIndex: null })
  assert.equal(withdrawn.options.keepalive, true)
}

{
  const h = harness()
  h.controller.start()
  h.controller.setBlock(1)
  const run = h.fire()
  await tick()
  h.controller.stop()
  const shownAfterStop = h.shown.length
  h.pending[0].resolve([{ participantId: 1, name: '늦음', version: 4, blockIndex: 0 }])
  await run
  assert.equal(h.shown.length, shownAfterStop)
  assert.equal(h.live().length, 0, '종료 뒤에는 다시 예약하지 않는다')
}

{
  const h = harness()
  h.controller.start()
  const run = h.fire()
  await tick()
  h.pending[0].resolve([{ participantId: 1, name: '가', version: 4, blockIndex: 0 }])
  await run
  const stale = h.timers.find((timer) => timer.live && timer.ms === 10000)
  assert.ok(stale)
  const poll = h.live().find((timer) => timer.ms === 2000)
  assert.ok(poll)
  poll.live = false
  const failing = poll.callback()
  await tick()
  h.pending[1].reject({ status: 500, code: 'X' })
  await failing
  assert.equal(h.live().at(0).ms, 2000, '첫 실패는 2초 뒤 다시')
  stale.live = false
  stale.callback()
  assert.deepEqual(h.shown.at(-1), [])
}

for (const status of [400, 401, 403, 404, 405, 501]) {
  const h = harness()
  h.controller.start()
  const run = h.fire()
  await tick()
  h.pending[0].reject({ status, code: 'X' })
  await run
  assert.equal(h.live().length, 0, String(status))
  assert.equal(h.shown.length, 0, '보인 적 없는 목록은 다시 지우지 않는다')
  h.controller.start()
  assert.equal(h.live().length, 0, '다시 시작해도 요청하지 않는다')
  h.controller.stop()
  assert.equal(h.sent.length, 1, '거절된 뒤에는 철회 요청도 보내지 않는다')
}

for (const status of [500, 502, 429]) {
  const h = harness()
  h.controller.start()
  const run = h.fire()
  await tick()
  h.pending[0].reject({ status, code: 'X' })
  await run
  assert.equal(h.live().length, 1, `${status}는 계속 다시 시도한다`)
}

{
  const h = harness()
  h.controller.start()
  h.controller.setBlock(2)
  let run = h.fire()
  await tick()
  h.pending[0].resolve([])
  await run
  h.controller.setBlock(null)
  run = h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, null)
  assert.equal(h.sent.at(-1).options.keepalive, undefined)
  const before = h.sent.length
  h.controller.stop()
  await run
  assert.equal(h.sent.length, before + 1)
  assert.deepEqual(h.sent.at(-1).payload, { sessionId: 'sess-1', version: 4, blockIndex: null })
  assert.equal(h.sent.at(-1).options.keepalive, true, '취소된 철회 대신 보관 요청을 보낸다')
}

{
  const h = harness()
  h.controller.start()
  h.controller.setBlock(2)
  let run = h.fire()
  await tick()
  h.pending[0].resolve([])
  await run
  h.controller.setBlock(null)
  run = h.fire()
  await tick()
  h.pending[1].reject({ status: 500, code: 'X' })
  await run
  const before = h.sent.length
  h.controller.stop()
  assert.equal(h.sent.length, before + 1, '실패한 철회는 종료할 때 다시 보낸다')
}

{
  const h = harness()
  h.controller.start()
  h.controller.setBlock(2)
  const run = h.fire()
  await tick()
  h.controller.stop()
  await run
  assert.equal(h.sent.at(-1).options.keepalive, true)
  assert.equal(h.sent.at(-1).payload.blockIndex, null)
}

{
  const h = harness()
  h.controller.start()
  const reply = [{ participantId: 1, name: '가', version: 4, blockIndex: 0 }]
  for (let i = 0; i < 3; i += 1) {
    const run = h.fire()
    await tick()
    h.pending[i].resolve(reply.map((peer) => ({ ...peer })))
    await run
  }
  assert.equal(h.shown.length, 1)
  const run = h.fire()
  await tick()
  h.pending[3].resolve([{ ...reply[0], blockIndex: 1 }])
  await run
  assert.equal(h.shown.length, 2, '내용이 달라지면 알린다')
  h.controller.stop()
  assert.equal(h.shown.length, 3)
  h.controller.stop()
  assert.equal(h.shown.length, 3, '이미 빈 목록은 다시 알리지 않는다')
  assert.ok(samePeers([], []) && !samePeers(reply, []))
}

{
  const list = [
    { participantId: 1, name: '가', version: 3, blockIndex: 1 },
    { participantId: 1, name: '가', version: 2, blockIndex: 4 },
    { participantId: 2, name: '나', version: 3, blockIndex: 99 },
  ]
  const chips = summarizePeers(list, 3, 7)
  assert.deepEqual(chips.map((chip) => chip.name), ['가', '나'])
  assert.equal(chips[0].description, '가 · 2번째 문단\n가 · 상대 화면(버전 2) 기준 5번째 문단')
  assert.equal(chips[1].description, '나 · 100번째 문단(이 화면에 없음)')
  assert.equal(summarizePeers(list.slice(0, 1), 3, 7, false)[0].description, '가 · 저장된 문서 기준 2번째 문단')
}

{
  const taskDoc = PmNode.fromJSON(schema, {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '실행 과제' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '소개' }] },
      { type: 'taskList', content: [
        { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '가' }] }] },
        { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '나' }] }] },
      ] },
    ],
  })
  assert.equal(countTextblocks(taskDoc), 4)
  const todoPeer = [{ participantId: 1, name: '가', version: 3, blockIndex: 3 }]
  const plugin = createPresencePlugin()
  let state = EditorState.create({ doc: taskDoc, plugins: [plugin] })
  state = state.apply(state.tr.setMeta(presencePluginKey, { peers: todoPeer, version: 3, dirty: false }))
  const anchoredAt = (current) => plugin.props.decorations(current).find().find((item) => item.type.attrs)?.from
  const secondTodo = (() => { let found = null; taskDoc.descendants((n, pos) => { if (n.isTextblock && n.textContent === '나') found = pos; return !n.isTextblock }); return found })()
  assert.equal(anchoredAt(state), secondTodo, '구조가 같으면 정확한 문단에 붙는다')
  assert.equal(isExact(state), true)

  const splitAt = 1 + taskDoc.child(0).nodeSize + 2
  const edited = state.apply(state.tr.split(splitAt))
  assert.equal(countTextblocks(edited.doc), 5)
  assert.equal(isExact(edited), false)
  assert.equal(plugin.props.decorations(edited).find().length, 0, '구조가 바뀌면 문단 옆 이름표를 그리지 않는다')
  const typed = edited.apply(edited.tr.insertText('글', edited.doc.content.size - 3))
  const stillDirty = typed.apply(typed.tr.setMeta(presencePluginKey, { peers: todoPeer, version: 3, dirty: true }))
  assert.equal(isExact(stillDirty), false)
  assert.equal(plugin.props.decorations(stillDirty).find().length, 0)
  const joined = stillDirty.apply(stillDirty.tr.join(splitAt + 1))
  assert.equal(countTextblocks(joined.doc), 4)
  assert.equal(isExact(joined), false)
  const saved = stillDirty.apply(stillDirty.tr.setMeta(presencePluginKey, { peers: [{ ...todoPeer[0], version: 4 }], version: 4, dirty: false }))
  assert.equal(isExact(saved), true)
  assert.equal(plugin.props.decorations(saved).find().length, 2)

  const typedOnly = state.apply(state.tr.insertText('abc', secondTodo + 1))
  assert.equal(isExact(typedOnly), true)
  assert.equal(anchoredAt(typedOnly), secondTodo)

  const firstTodo = (() => { let found = null; taskDoc.descendants((n, pos) => { if (n.isTextblock && n.textContent === '가') found = pos; return !n.isTextblock }); return found })()
  const moved = state.apply(state.tr.delete(secondTodo - 1, secondTodo + 3).insert(firstTodo - 1, taskDoc.nodeAt(secondTodo - 1)))
  assert.equal(countTextblocks(moved.doc), 4)
  assert.equal(isExact(moved), false)
  assert.equal(plugin.props.decorations(moved).find().length, 0)

  const movedParagraph = state.apply(state.tr.delete(taskDoc.child(0).nodeSize, taskDoc.child(0).nodeSize + taskDoc.child(1).nodeSize).insert(taskDoc.content.size - taskDoc.child(0).nodeSize - taskDoc.child(1).nodeSize + taskDoc.child(0).nodeSize, taskDoc.child(1)))
  assert.equal(isExact(movedParagraph), false)

  const longTyping = state.apply(state.tr.insertText('abc', 3).insertText('x', 5).delete(4, 5))
  assert.equal(isExact(longTyping), true)
  const marked = state.apply(state.tr.addMark(taskDoc.child(0).nodeSize + 1, taskDoc.child(0).nodeSize + 3, schema.marks.bold.create()))
  assert.equal(isExact(marked), true)

  assert.equal(summarizePeers(todoPeer, 3, countTextblocks(edited.doc), isExact(edited))[0].description, '가 · 저장된 문서 기준 4번째 문단')
}

{
  const text = (value) => ({ type: 'text', text: value })
  const para = (...content) => ({ type: 'paragraph', content })
  const cell = (type, value) => ({ type, attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [para(text(value))] })
  const converted = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [text('핵심 회의 요약')] },
      para(text('첫 줄'), { type: 'hardBreak' }, text('둘째 줄')),
      { type: 'heading', attrs: { level: 2 }, content: [text('회의 목적')] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [para(text('목적'))] }] },
      { type: 'heading', attrs: { level: 2 }, content: [text('주요 결정 사항')] },
      para(text('해당 없음')),
      { type: 'heading', attrs: { level: 2 }, content: [text('실행 과제')] },
      { type: 'table', content: [
        { type: 'tableRow', content: [cell('tableHeader', '과제 내용'), cell('tableHeader', '담당자'), cell('tableHeader', '기한')] },
        { type: 'tableRow', content: [cell('tableCell', '작업'), cell('tableCell', '미정'), cell('tableCell', '미정')] },
      ] },
      { type: 'heading', attrs: { level: 2 }, content: [text('다음 회의 일정')] },
      { type: 'bulletList', content: [{ type: 'listItem', content: [para(text('일시: 미정 / 안건: 미정'))] }] },
    ],
  }
  const parsed = PmNode.fromJSON(schema, converted)
  parsed.check()
  const kinds = new Set()
  parsed.descendants((child) => { kinds.add(child.type.name) })
  assert.deepEqual([...kinds].sort(), ['bulletList', 'hardBreak', 'heading', 'listItem', 'paragraph', 'table', 'tableCell', 'tableHeader', 'tableRow', 'text'])
  const roundTrip = parsed.toJSON()
  assert.equal(JSON.stringify(roundTrip), JSON.stringify(converted), '편집기를 거쳐도 노드와 속성이 그대로다')
  assert.equal(countTextblocks(parsed), 15)
}

{
  const makeTarget = () => {
    const listeners = new Map()
    return {
      listeners,
      on(name, fn) { listeners.set(name, [...(listeners.get(name) ?? []), fn]) },
      off(name, fn) { listeners.set(name, (listeners.get(name) ?? []).filter((item) => item !== fn)) },
      addEventListener(name, fn) { this.on(name, fn) },
      removeEventListener(name, fn) { this.off(name, fn) },
      emit(name) { for (const fn of listeners.get(name) ?? []) fn() },
      count() { return [...listeners.values()].reduce((sum, list) => sum + list.length, 0) },
    }
  }
  const selection = { pos: starts[1] + 1 }
  const fakeEditor = Object.assign(makeTarget(), { focused: false, view: { hasFocus() { return fakeEditor.focused } } })
  const lifecyclePlugin = createPresencePlugin()
  const stateWith = (pos) => EditorState.create({ doc, selection: TextSelection.create(doc, pos), plugins: [lifecyclePlugin] })
  let currentState = stateWith(selection.pos)
  Object.defineProperty(fakeEditor, 'state', { get: () => (currentState.selection.from === selection.pos ? currentState : (currentState = currentState.apply(currentState.tr.setSelection(TextSelection.create(currentState.doc, selection.pos))))) })
  fakeEditor.dispatch = (tr) => { currentState = currentState.apply(tr) }
  const fakeDocument = Object.assign(makeTarget(), { hidden: false })
  const fakeWindow = makeTarget()
  const h = harness()
  const dispose = bindPresence({ editor: fakeEditor, controller: h.controller, doc: fakeDocument, win: fakeWindow })
  assert.equal(h.controller.running, true, '보이는 화면에서 시작한다')
  fakeEditor.focused = true
  fakeEditor.emit('focus')
  assert.equal(h.controller.block, 1)
  selection.pos = starts[3] + 1
  fakeEditor.emit('selectionUpdate')
  assert.equal(h.controller.block, 3)
  selection.pos = starts[5] + 1
  fakeEditor.emit('update')
  assert.equal(h.controller.block, 5)
  fakeEditor.focused = false
  fakeEditor.emit('blur')
  assert.equal(h.controller.block, null)
  fakeEditor.emit('selectionUpdate')
  assert.equal(h.controller.block, null, '포커스가 없으면 위치를 알리지 않는다')
  fakeDocument.hidden = true
  fakeDocument.emit('visibilitychange')
  assert.equal(h.controller.running, false, '숨기면 멈춘다')
  fakeDocument.hidden = false
  fakeDocument.emit('visibilitychange')
  assert.equal(h.controller.running, true, '다시 보이면 이어 간다')
  fakeWindow.emit('pagehide')
  assert.equal(h.controller.running, false, '페이지를 떠나면 멈춘다')
  fakeDocument.emit('visibilitychange')
  assert.equal(h.controller.running, true)
  dispose()
  assert.equal(h.controller.running, false, '해제하면 멈춘다')
  assert.equal(fakeEditor.count() + fakeDocument.count() + fakeWindow.count(), 0, '등록한 수신기를 모두 지운다')

  fakeEditor.focused = true
  selection.pos = starts[2] + 1
  const again = harness()
  const disposeAgain = bindPresence({ editor: fakeEditor, controller: again.controller, doc: fakeDocument, win: fakeWindow })
  assert.equal(again.controller.block, 2)
  disposeAgain()
  assert.equal(fakeEditor.count() + fakeDocument.count() + fakeWindow.count(), 0)
  fakeDocument.hidden = true
  const hiddenRun = harness()
  const disposeHidden = bindPresence({ editor: fakeEditor, controller: hiddenRun.controller, doc: fakeDocument, win: fakeWindow })
  assert.equal(hiddenRun.controller.running, false)
  disposeHidden()
}


{
  const selection = { pos: starts[3] + 1 }
  const lifecyclePlugin = createPresencePlugin()
  let currentState = EditorState.create({ doc, selection: TextSelection.create(doc, selection.pos), plugins: [lifecyclePlugin] })
  const listeners = new Map()
  const fakeEditor = {
    focused: true,
    view: { hasFocus: () => true },
    get state() { return currentState },
    on(name, fn) { listeners.set(name, [...(listeners.get(name) ?? []), fn]) },
    off(name, fn) { listeners.set(name, (listeners.get(name) ?? []).filter((item) => item !== fn)) },
    emit(name) { for (const fn of listeners.get(name) ?? []) fn() },
    apply(tr) { currentState = currentState.apply(tr) },
  }
  const noop = { hidden: false, addEventListener() {}, removeEventListener() {} }
  const h = harness({ isExact: () => isExact(currentState) })
  const dispose = bindPresence({ editor: fakeEditor, controller: h.controller, doc: noop, win: noop })
  fakeEditor.apply(currentState.tr.setMeta(presencePluginKey, { peers: [], version: 4, dirty: false }))
  fakeEditor.emit('transaction')

  let run = h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, 3, '구조가 같으면 현재 위치를 알린다')
  h.pending.at(-1).resolve([])
  await run

  fakeEditor.apply(currentState.tr.split(starts[1] + 3))
  fakeEditor.emit('update')
  fakeEditor.emit('transaction')
  assert.equal(isExact(currentState), false)
  assert.equal(h.live().at(0).ms, 0, '구조가 어긋나면 바로 위치를 거둔다')
  run = h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, null)
  assert.equal(h.sent.at(-1).payload.version, 4)
  h.pending.at(-1).resolve([])
  await run

  fakeEditor.apply(currentState.tr.setSelection(TextSelection.create(currentState.doc, starts[2] + 3)))
  fakeEditor.emit('selectionUpdate')
  h.clock.now += 1000
  run = h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, null, '저장 전에는 선택이 바뀌어도 알리지 않는다')
  h.pending.at(-1).resolve([])
  await run

  fakeEditor.apply(currentState.tr.setMeta(presencePluginKey, { peers: [], version: 5, dirty: false }))
  fakeEditor.emit('transaction')
  assert.equal(h.live().at(0).ms, 0, '저장되면 바로 현재 위치를 이어서 알린다')
  run = h.fire()
  await tick()
  assert.equal(h.sent.at(-1).payload.blockIndex, selectionBlockIndex(currentState))
  assert.notEqual(h.sent.at(-1).payload.blockIndex, null)
  h.pending.at(-1).resolve([])
  await run
  dispose()
}

console.log('PASS: presence payload/response rules, real-schema block ordinals, unsaved structure fallback, serialized polling, stale guards, withdrawal races, stop statuses, equal-response suppression, lifecycle binding, converter document rendering (#20)')

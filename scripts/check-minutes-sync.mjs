import assert from 'node:assert/strict'
import { getSchema } from '@tiptap/core'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import { history, redo, undo } from '@tiptap/pm/history'
import { createCanvasExtensions } from '../src/features/minutes/components/canvas/canvasExtensions.js'
import { createDocumentGuardPlugin, replaceDocumentMeta } from '../src/features/minutes/components/canvas/documentGuard.js'
import { MAX_NODES } from '../src/features/minutes/components/canvas/documentLimits.js'
import { commentPluginKey, createCommentPlugin } from '../src/features/minutes/components/canvas/comments/commentPlugin.js'
import MinutesAutosaveController from '../src/features/minutes/components/canvas/MinutesAutosaveController.js'
import MinutesSyncController, { SYNC_INTERVAL, bindMinutesSync, isSyncPaused } from '../src/features/minutes/components/canvas/MinutesSyncController.js'
import { exclusiveWrite, publishInOrder, runPanelOperation } from '../src/features/minutes/components/canvas/minutesOperations.js'
import { replaceDocumentTransaction, replaceEditorDocument } from '../src/features/minutes/components/canvas/replaceDocument.js'
import { minutesDocument } from '../src/features/minutes/api/minutesDocumentMock.js'

const schema = getSchema(createCanvasExtensions())
const clone = (value) => structuredClone(value)
const tick = () => new Promise((resolve) => setImmediate(resolve))
const settle = async () => {
  for (let i = 0; i < 5; i += 1) await tick()
}
const sameDocument = (left, right) => schema.nodeFromJSON(left).eq(schema.nodeFromJSON(right))
const ME = { participantId: 10, name: '홍길동' }
const OTHER = { participantId: 11, name: '김철수' }

// 문서에서 글자가 처음 나오는 위치
function textPos(doc, needle) {
  let found = null
  doc.descendants((node, pos) => {
    if (found !== null) return false
    if (node.isText && node.text.includes(needle)) found = pos + node.text.indexOf(needle)
    return found === null
  })
  assert.notEqual(found, null, needle)
  return found
}

const retitle = (text) => (doc) => {
  doc.content[0].content[0].text = text
  return doc
}

function fakeTimers() {
  const list = []
  return {
    list,
    setTimer: (callback, ms) => {
      const timer = { callback, ms, live: true }
      list.push(timer)
      return timer
    },
    clearTimer: (timer) => { timer.live = false },
    live: () => list.filter((timer) => timer.live),
    async fire() {
      const timer = list.find((item) => item.live)
      assert.ok(timer, '예약된 타이머가 있어야 한다')
      timer.live = false
      await timer.callback()
    },
  }
}

// TipTap Editor.dispatchTransaction과 같은 순서로 동작한다. 거절된 변경은 버리고, preventUpdate가 없고 문서가 바뀐 때만 update(자동 저장의 change)를 부른다.
// 실행 취소 기록은 StarterKit의 UndoRedo가 쓰는 ProseMirror history 플러그인 그대로다.
function createFakeEditor(content, { onUpdate } = {}) {
  let state = EditorState.create({ schema, doc: schema.nodeFromJSON(content), plugins: [createDocumentGuardPlugin(), createCommentPlugin(), history()] })
  const editor = {
    schema,
    isDestroyed: false,
    updates: 0,
    transactions: 0,
    get state() { return state },
    getJSON: () => state.doc.toJSON(),
    view: {
      composing: false,
      get state() { return state },
      dispatch(tr) {
        const result = state.applyTransaction(tr)
        if (!result.transactions.includes(tr)) return
        const before = state
        state = result.state
        editor.transactions += 1
        if (tr.getMeta('preventUpdate') || !result.transactions.some((item) => item.docChanged) || before.doc.eq(state.doc)) return
        editor.updates += 1
        onUpdate?.(editor)
      },
      updateState(next) { state = next },
    },
  }
  return editor
}

// 응답 시점을 검사가 정하는 가짜 서버. resolve()에 값을 주지 않으면 그때의 서버 문서를 돌려준다.
function createServer(content, version) {
  const server = { version, content: clone(content), lastEditor: OTHER, updatedAt: '2026-12-16T09:30:00', publishedAt: null, publishedBy: null, loads: [], saves: [], held: [], hold: false }
  server.view = () => ({
    meeting: { meetingId: 1 },
    viewer: { participantId: ME.participantId, name: ME.name, canEdit: true, canPublish: true },
    minutes: { status: 'COMPLETED', content: clone(server.content), version: server.version, lastEditor: server.lastEditor, updatedAt: server.updatedAt,
      publishedAt: server.publishedAt, publishedBy: server.publishedBy },
  })
  server.load = ({ signal } = {}) => new Promise((resolve, reject) => {
    const request = { signal, resolve: (view = server.view()) => resolve(view), reject }
    server.loads.push(request)
    signal?.addEventListener('abort', () => reject(Object.assign(new Error('canceled'), { name: 'CanceledError' })), { once: true })
  })
  const perform = ({ baseVersion, content: next }) => {
    server.saves.push({ baseVersion, content: next })
    if (server.publishedAt) throw { status: 409, code: 'MINUTES_PUBLISHED' }
    if (sameDocument(next, server.content)) return { version: server.version, revisionNo: server.version, lastEditor: server.lastEditor, updatedAt: server.updatedAt }
    if (baseVersion !== server.version) throw { status: 409, code: 'MINUTES_EDIT_CONFLICT' }
    server.version += 1
    server.content = clone(next)
    server.lastEditor = ME
    server.updatedAt = `2026-12-16T09:${String(30 + server.version).padStart(2, '0')}:00`
    return { version: server.version, revisionNo: server.version, lastEditor: ME, updatedAt: server.updatedAt }
  }
  server.save = (payload) => {
    if (!server.hold) return Promise.resolve().then(() => perform(payload))
    return new Promise((resolve, reject) => server.held.push(() => Promise.resolve().then(() => perform(payload)).then(resolve, reject)))
  }
  server.otherSaves = (edit) => {
    server.content = edit(clone(server.content))
    server.version += 1
    server.lastEditor = OTHER
    server.updatedAt = `2026-12-16T09:${String(30 + server.version).padStart(2, '0')}:00`
  }
  server.otherPublishes = () => {
    server.publishedAt = '2026-12-16T10:00:00'
    server.publishedBy = OTHER
  }
  return server
}

function harness({ content = minutesDocument, version = 3, history = false } = {}) {
  const server = createServer(content, version)
  const saveTimers = fakeTimers()
  const syncTimers = fakeTimers()
  const clock = { now: 100000 }
  const saved = []
  const historyReplies = []
  // 편집 마침 기록 요청은 historyReplies[i](값)으로 끝내고, historyReplies[i].reject(오류)로 실패시킨다.
  const autosave = new MinutesAutosaveController({
    content: clone(content), version, updatedAt: server.updatedAt, save: server.save, loadLatest: server.load, onSaved: (metadata) => saved.push(metadata),
    saveEditHistory: history ? () => new Promise((resolve, reject) => historyReplies.push(Object.assign(resolve, { reject }))) : null, pendingHistory: history,
    setTimer: saveTimers.setTimer, clearTimer: saveTimers.clearTimer, now: () => clock.now,
  })
  const reloaded = []
  autosave.setOnPublished((latest) => reloaded.push(latest))
  const editor = createFakeEditor(content, { onUpdate: (current) => autosave.change(current.getJSON()) })
  autosave.start()
  const notices = []
  const applied = []
  const published = []
  const sync = new MinutesSyncController({
    meetingId: '1', autosave, load: server.load, replace: (next, base) => replaceEditorDocument(editor, next, base),
    onNotice: (value) => notices.push(value), onApplied: (latest) => applied.push(latest), onPublished: (latest) => published.push(latest),
    setTimer: syncTimers.setTimer, clearTimer: syncTimers.clearTimer, now: () => clock.now,
  })
  const type = (needle, text) => editor.view.dispatch(editor.state.tr.insertText(text, textPos(editor.state.doc, needle)))
  const runSaves = async () => {
    while (saveTimers.live().length) {
      await saveTimers.fire()
      await autosave.pendingCommit
    }
  }
  // 예약된 확인을 하나 실행하고, 요청이 나갔으면 그 요청을 돌려준다.
  const poll = async () => {
    const before = server.loads.length
    await syncTimers.fire()
    await tick()
    return server.loads.length > before ? server.loads.at(-1) : null
  }
  const pollNow = async () => {
    const before = server.loads.length
    await sync.poll()
    return server.loads.length > before ? server.loads.at(-1) : null
  }
  return { server, saveTimers, syncTimers, clock, autosave, editor, sync, saved, notices, applied, published, reloaded, historyReplies, type, runSaves, poll, pollNow }
}

// 멈춤 조건
for (const state of [{ publishing: true }, { preview: true }, { conflict: true }, { locked: true }, { resolving: true }, { busy: true }]) {
  assert.equal(isSyncPaused(state), true, JSON.stringify(state))
}
assert.equal(isSyncPaused({}), false)
assert.equal(isSyncPaused({ publishing: false, preview: false, conflict: false, locked: undefined, resolving: false, busy: false }), false)

// 문서 교체 변경: 달라진 구간만 바꾸고, 선택·의견 작성 범위가 따라가고, 표 구조 검사를 건너뛴다.
{
  const plugins = [createDocumentGuardPlugin(), createCommentPlugin()]
  let state = EditorState.create({ schema, doc: schema.nodeFromJSON(minutesDocument), plugins })
  const cursor = textPos(state.doc, '을 우선 제공합니다')
  const quoted = textPos(state.doc, '회의록 안내 문구 검토')
  state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, cursor)).setMeta(commentPluginKey, { draft: { from: quoted, to: quoted + '회의록 안내 문구 검토'.length } }))
  assert.equal(replaceDocumentTransaction(state, state.doc), null, '같은 문서면 변경이 없다')

  const remote = retitle('핵심 요약 (12월 16일 수정)')(clone(minutesDocument))
  const tr = replaceDocumentTransaction(state, schema.nodeFromJSON(remote))
  assert.equal(tr.getMeta(replaceDocumentMeta), true)
  assert.equal(tr.getMeta('addToHistory'), false)
  assert.equal(tr.getMeta('preventUpdate'), true)
  assert.equal(tr.steps.length, 1)
  assert.equal(tr.scrolledIntoView, false, '선택 위치로 스크롤하지 않는다')
  const next = state.apply(tr)
  assert.ok(next.doc.eq(schema.nodeFromJSON(remote)))
  assert.equal(next.selection.from, textPos(next.doc, '을 우선 제공합니다'), '바뀌지 않은 글의 커서는 같은 글자 앞에 남는다')
  const draft = commentPluginKey.getState(next).draft
  assert.equal(next.doc.textBetween(draft.from, draft.to), '회의록 안내 문구 검토', '의견 작성 범위도 같은 글에 남는다')

  // 같은 글자가 이어지는 경우(앞뒤 비교가 겹침)에도 정확히 바꾼다.
  const repeat = (text) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
  const short = EditorState.create({ schema, doc: schema.nodeFromJSON(repeat('aa')) })
  assert.ok(short.apply(replaceDocumentTransaction(short, schema.nodeFromJSON(repeat('aaa')))).doc.eq(schema.nodeFromJSON(repeat('aaa'))))
  assert.ok(short.apply(replaceDocumentTransaction(short, schema.nodeFromJSON(repeat('a')))).doc.eq(schema.nodeFromJSON(repeat('a'))))

  // 편집 화면에서는 막는 머리 행 변경도 다른 참여자의 저장 문서(되돌리기 결과 등)이면 그대로 넣는다.
  const headerChanged = clone(minutesDocument)
  headerChanged.content[5].content[0].content.pop()
  headerChanged.content[5].content.forEach((row) => row.content.splice(2))
  const headerTarget = schema.nodeFromJSON(headerChanged)
  const plain = state.tr.replaceWith(0, state.doc.content.size, headerTarget.content)
  assert.equal(state.applyTransaction(plain).state, state, '메타 없는 같은 변경은 문서 보호가 막는다')
  assert.ok(state.applyTransaction(replaceDocumentTransaction(state, headerTarget)).state.doc.eq(headerTarget))
}

// 편집기에 넣기: 조합 입력 중·편집기 문서가 저장 기준과 다름·schema에 없는 문서는 바꾸지 않고, 문서 제한 검사가 막으면 상태를 통째로 바꾼다.
{
  const editor = createFakeEditor(minutesDocument)
  const remote = retitle('새 제목')(clone(minutesDocument))
  editor.view.composing = true
  assert.deepEqual(replaceEditorDocument(editor, remote, minutesDocument), { status: 'busy' })
  editor.view.composing = false
  assert.deepEqual(replaceEditorDocument(editor, { type: 'doc', content: [{ type: 'unknown' }] }, minutesDocument), { status: 'invalid' })
  assert.deepEqual(replaceEditorDocument(editor, remote, retitle('다른 기준')(clone(minutesDocument))), { status: 'diverged' })
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(minutesDocument)), '바꾸지 않은 경우 문서가 그대로다')
  const result = replaceEditorDocument(editor, remote, minutesDocument)
  assert.equal(result.status, 'applied')
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(remote)))
  assert.deepEqual(result.content, editor.getJSON())
  assert.equal(editor.updates, 0, 'update 이벤트를 부르지 않는다')

  const huge = { type: 'doc', content: Array.from({ length: Math.ceil(MAX_NODES / 2) + 10 }, (_, i) => ({ type: 'paragraph', content: [{ type: 'text', text: `문단 ${i}` }] })) }
  const big = replaceEditorDocument(editor, huge, editor.getJSON())
  assert.equal(big.status, 'applied')
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(huge)), '문서 제한 검사가 막아도 서버 문서로 바꾼다')
}

// 고친 내용이 없으면 새 버전을 바로 넣고, 컨트롤러 version과 "수정됨 (이름)"을 바꾸고, 그 뒤 입력은 새 version으로 저장한다.
{
  const h = harness()
  assert.equal(h.syncTimers.live().length, 0, '만들 때는 멈춰 있다')
  h.sync.setPaused(false)
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL], '첫 확인은 한 주기 뒤')
  const cursor = textPos(h.editor.state.doc, '을 우선 제공합니다')
  h.editor.view.dispatch(h.editor.state.tr.setSelection(TextSelection.create(h.editor.state.doc, cursor)))
  h.server.otherSaves(retitle('핵심 요약 (12월 16일 수정)'))
  const request = await h.poll()
  assert.ok(request, '요청을 보낸다')
  assert.equal(h.syncTimers.live().length, 0, '응답 전에는 다음 확인을 예약하지 않는다')
  request.resolve()
  await settle()
  assert.ok(sameDocument(h.editor.getJSON(), h.server.content), '편집기 문서가 서버 문서로 바뀐다')
  assert.equal(h.autosave.version, 4)
  assert.deepEqual([h.autosave.getSnapshot().status, h.autosave.getSnapshot().dirty, h.autosave.getSnapshot().version], ['saved', false, 4])
  assert.equal(h.editor.updates, 0, '교체를 내 입력으로 세지 않는다')
  assert.deepEqual(h.saved.at(-1), { version: 4, lastEditor: OTHER, updatedAt: h.server.updatedAt })
  assert.equal(h.applied.length, 1, '의견 목록을 다시 읽는다')
  assert.deepEqual(h.notices, [], '알림을 띄우지 않는다')
  assert.equal(h.editor.state.selection.from, textPos(h.editor.state.doc, '을 우선 제공합니다'))
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL])
  h.type('을 우선 제공합니다', '반드시 ')
  await h.runSaves()
  assert.equal(h.server.saves.at(-1).baseVersion, 4)
  assert.deepEqual([h.autosave.version, h.autosave.conflict], [5, false])

  // 같은 version이나 더 낮은 version은 아무것도 하지 않는다.
  const transactions = h.editor.transactions
  const same = await h.poll()
  same.resolve()
  await settle()
  const older = h.server.view()
  older.minutes.version = 2
  older.minutes.content = retitle('옛 제목')(older.minutes.content)
  const old = await h.poll()
  old.resolve(older)
  await settle()
  assert.deepEqual([h.applied.length, h.notices.length, h.editor.transactions], [1, 0, transactions])
  assert.ok(h.editor.state.doc.textContent.includes('반드시'))
}

// 실행 취소: 자동 교체는 history 플러그인에 남지 않는다. 실행 취소·다시 실행은 교체 앞뒤의 내 입력만 되돌리고, 교체 전 문서(옛 제목)를 되살리지 않는다.
{
  const h = harness()
  h.sync.setPaused(false)
  const step = (command) => command(h.editor.state, h.editor.view.dispatch)
  const seen = () => [h.editor.state.doc.firstChild.textContent, h.editor.state.doc.textContent.includes('앞 입력'), h.editor.state.doc.textContent.includes('뒤 입력')]
  h.type('을 우선 제공합니다', '앞 입력 ')
  await h.runSaves()
  h.server.otherSaves(retitle('다른 참여자 제목'))
  const request = await h.poll()
  request.resolve()
  await settle()
  assert.equal(h.applied.length, 1)
  h.type('첫 출시 범위', '뒤 입력 ')
  assert.deepEqual(seen(), ['다른 참여자 제목', true, true])
  assert.equal(step(undo), true)
  assert.deepEqual(seen(), ['다른 참여자 제목', true, false])
  assert.equal(step(undo), true)
  assert.deepEqual(seen(), ['다른 참여자 제목', false, false])
  assert.equal(step(undo), false, '더 되돌릴 내 입력이 없으면 멈춘다')
  assert.deepEqual(seen(), ['다른 참여자 제목', false, false], '옛 제목으로 돌아가지 않는다')
  assert.equal(step(redo), true)
  assert.deepEqual(seen(), ['다른 참여자 제목', true, false])
  assert.equal(step(redo), true)
  assert.equal(step(redo), false)
  assert.deepEqual(seen(), ['다른 참여자 제목', true, true])
  await h.runSaves()
  assert.deepEqual([h.server.saves.at(-1).baseVersion, h.autosave.conflict], [5, false], '되돌린 결과는 내 입력으로 새 version에 저장한다')
  assert.ok(sameDocument(h.server.content, h.editor.getJSON()))

  // 교체 구간이 내 입력을 덮었으면 그 입력은 되돌리지 못하고, 교체한 서버 문서가 그대로 남는다.
  const editor = createFakeEditor(minutesDocument)
  editor.view.dispatch(editor.state.tr.insertText('내 입력 ', textPos(editor.state.doc, '을 우선 제공합니다')))
  const saved = editor.getJSON()
  const spanning = retitle('다른 참여자 제목')(clone(saved))
  spanning.content[3].content[0].content[0].content[0].text = '다른 참여자 결정'
  assert.equal(replaceEditorDocument(editor, spanning, saved).status, 'applied')
  undo(editor.state, editor.view.dispatch)
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(spanning)))
  redo(editor.state, editor.view.dispatch)
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(spanning)))

  // 문서 제한 검사 때문에 편집기 상태를 새로 만들면 실행 취소 기록이 비어 교체 전 문서로 돌아갈 수 없다.
  editor.view.dispatch(editor.state.tr.insertText('마지막 입력 ', textPos(editor.state.doc, '을 우선 제공합니다')))
  const huge = { type: 'doc', content: Array.from({ length: Math.ceil(MAX_NODES / 2) + 10 }, (_, i) => ({ type: 'paragraph', content: [{ type: 'text', text: `문단 ${i}` }] })) }
  assert.equal(replaceEditorDocument(editor, huge, editor.getJSON()).status, 'applied')
  assert.equal(undo(editor.state, editor.view.dispatch), false)
  assert.ok(editor.state.doc.eq(schema.nodeFromJSON(huge)))
}

// 고치는 중이면 문서를 바꾸지 않고 알린다. 남은 저장이 409면 충돌 상태가 되고 확인을 쉰다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.type('을 우선 제공합니다', '내가 쓰는 중 ')
  h.server.otherSaves(retitle('다른 참여자 제목'))
  const request = await h.poll()
  assert.ok(request, '저장 예약 중에도 확인한다')
  request.resolve()
  await settle()
  assert.deepEqual(h.notices, [4])
  assert.equal(h.applied.length, 0)
  assert.ok(h.editor.state.doc.textContent.includes('내가 쓰는 중'))
  assert.ok(!h.editor.state.doc.textContent.includes('다른 참여자 제목'))
  await h.runSaves()
  assert.equal(h.autosave.getSnapshot().conflict, true)
  assert.equal(isSyncPaused({ conflict: h.autosave.getSnapshot().conflict }), true)
  assert.equal(await h.poll(), null, '충돌 중에는 요청하지 않는다')
  assert.equal(h.sync.receive(h.server.view(), h.autosave.baseline), 'waiting')
  assert.deepEqual(h.notices, [4], '알림을 다시 보내지 않는다')
  assert.ok(h.editor.state.doc.textContent.includes('내가 쓰는 중'), '충돌 뒤에도 내 내용이 남는다')
}

// 알린 뒤 남은 저장이 받아들여지면(같은 문서) 다음 확인에서 알림을 지운다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.type('을 우선 제공합니다', '같은 수정 ')
  const mine = h.editor.getJSON()
  h.server.otherSaves(() => clone(mine))
  const first = await h.poll()
  first.resolve()
  await settle()
  assert.deepEqual(h.notices, [4])
  await h.runSaves()
  assert.deepEqual([h.autosave.version, h.autosave.conflict, h.autosave.getSnapshot().dirty], [4, false, false])
  const second = await h.poll()
  second.resolve()
  await settle()
  assert.deepEqual(h.notices, [4, null])
  assert.equal(h.applied.length, 0)
}

// 요청을 보낸 뒤 응답 전에 입력하면, 응답을 받은 자리에서 다시 확인해 문서를 바꾸지 않고 알린다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.server.otherSaves(retitle('다른 참여자 제목'))
  const request = await h.poll()
  h.type('을 우선 제공합니다', '응답 전 입력 ')
  request.resolve()
  await settle()
  assert.deepEqual(h.notices, [4])
  assert.equal(h.applied.length, 0)
  assert.ok(h.editor.state.doc.textContent.includes('응답 전 입력'))
}

// 조합 입력(IME) 중이면 기다렸다가, 끝난 뒤 고친 내용이 없으면 다음 확인에서 넣는다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.server.otherSaves(retitle('다른 참여자 제목'))
  h.editor.view.composing = true
  const first = await h.poll()
  first.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.notices.length], [0, 0])
  h.editor.view.composing = false
  const second = await h.poll()
  second.resolve()
  await settle()
  assert.equal(h.applied.length, 1)
  assert.ok(sameDocument(h.editor.getJSON(), h.server.content))
}

// 편집기 문서가 저장 기준과 다르면(알리지 않은 변경) 바꾸지 않고 알린다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.editor.view.dispatch(h.editor.state.tr.insertText('숨은 변경 ', textPos(h.editor.state.doc, '을 우선 제공합니다')).setMeta('preventUpdate', true))
  assert.equal(h.autosave.getSnapshot().dirty, false)
  h.server.otherSaves(retitle('다른 참여자 제목'))
  const request = await h.poll()
  request.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.notices], [0, [4]])
  assert.ok(h.editor.state.doc.textContent.includes('숨은 변경'))
}

// 요청을 보낸 뒤 내 저장이 끝났으면 그 응답은 버리고, 다음 확인이 새 문서를 넣는다. 내 version 이하인 문서는 넣지 않는다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.type('을 우선 제공합니다', '저장 전 입력 ')
  const request = await h.poll()
  const beforeSave = h.server.view()
  await h.runSaves()
  assert.equal(h.autosave.version, 4)
  h.server.otherSaves(retitle('내 저장 뒤 다른 참여자 제목'))
  const baselineAtRequest = h.autosave.baseline - 1
  request.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.notices.length], [0, 0], '요청 뒤에 내 저장이 끝난 응답은 버린다')
  assert.ok(!h.editor.state.doc.textContent.includes('내 저장 뒤 다른 참여자 제목'))
  assert.equal(h.sync.receive(beforeSave, baselineAtRequest), 'stale')
  assert.equal(h.sync.receive(beforeSave, h.autosave.baseline), 'current', '내 version 이하인 문서는 넣지 않는다')
  const next = await h.poll()
  next.resolve()
  await settle()
  assert.equal(h.applied.length, 1)
  assert.ok(sameDocument(h.editor.getJSON(), h.server.content))
  assert.ok(h.editor.state.doc.textContent.includes('저장 전 입력'), '다른 참여자의 문서에는 내가 저장한 글이 들어 있다')
}

// 내 저장이 진행 중이면 요청하지 않고, 응답을 받을 때 저장 중이면 그 응답을 버린다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.server.hold = true
  h.type('을 우선 제공합니다', '저장 중 ')
  const request = await h.poll()
  assert.ok(request)
  h.saveTimers.fire()
  await tick()
  assert.equal(h.autosave.inFlight, true)
  h.server.otherSaves(retitle('다른 참여자 제목'))
  request.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.notices.length], [0, 0])
  assert.equal(await h.poll(), null, '저장 중에는 요청하지 않는다')
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL])
  h.server.held.shift()()
  await settle()
  assert.equal(h.autosave.getSnapshot().conflict, true)
}

// 편집 마침 기록을 보내는 중이면 기다렸다가 다음 확인에서 넣는다.
{
  const h = harness({ history: true })
  h.sync.setPaused(false)
  h.autosave.finishEditing()
  assert.equal(h.autosave.savingHistory, true)
  h.server.otherSaves(retitle('다른 참여자 제목'))
  const first = await h.poll()
  first.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.notices.length], [0, 0])
  h.historyReplies[0]({ historySaved: true })
  await settle()
  const second = await h.poll()
  second.resolve()
  await settle()
  assert.equal(h.applied.length, 1)
}

// 멈춤: 컨트롤러 멈춤, 배타 작업, 버전 미리보기, 최신 내용으로 바꾸기, 배포 뒤, 숨긴 탭에서는 요청하지 않는다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.sync.setPaused(true)
  assert.equal(h.syncTimers.live().length, 0)
  assert.equal(await h.pollNow(), null)
  h.sync.setPaused(false)
  let duringExclusive
  await h.autosave.exclusive(async () => { duringExclusive = await h.pollNow() })
  assert.equal(duringExclusive, null, '배타 작업 중')
  h.autosave.setPaused(true)
  h.sync.cancelTimer()
  assert.equal(await h.pollNow(), null, '버전 미리보기 중')
  h.autosave.setPaused(false)
  let finishResolve
  const resolving = h.autosave.resolve(() => new Promise((resolve) => { finishResolve = resolve }), () => {})
  h.sync.cancelTimer()
  assert.equal(await h.pollNow(), null, '최신 내용으로 바꾸는 중')
  finishResolve(h.server.view())
  await resolving
  h.sync.cancelTimer()
  h.sync.setHidden(true)
  assert.equal(h.syncTimers.live().length, 0, '탭을 숨기면 예약을 지운다')
  assert.equal(await h.pollNow(), null)
  h.sync.setHidden(false)
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [0], '다시 보이면 바로 확인한다')
  h.autosave.markPublished()
  assert.equal(await h.poll(), null, '배포 뒤')
  assert.equal(h.server.loads.length, 0)
}

// 멈춤이 풀리면 마지막 확인에서 주기가 지난 만큼만 기다린다.
{
  const h = harness()
  h.sync.setPaused(false)
  const request = await h.poll()
  request.resolve()
  await settle()
  h.clock.now += 1000
  h.sync.setPaused(true)
  h.clock.now += 1000
  h.sync.setPaused(false)
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL - 2000])
  h.sync.setPaused(true)
  h.clock.now += 60000
  h.sync.setPaused(false)
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [0])
}

// 요청은 하나씩: 진행 중에는 새 요청을 보내지 않고, 끝난 뒤에 다음 확인을 예약한다. 멈추면 진행 중 요청을 취소하고 늦은 응답을 버린다.
{
  const h = harness()
  h.sync.setPaused(false)
  const request = await h.poll()
  assert.equal(await h.pollNow(), null)
  assert.equal(h.server.loads.length, 1)
  assert.equal(h.syncTimers.live().length, 0)
  request.resolve()
  await settle()
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL])
  const late = await h.poll()
  h.server.otherSaves(retitle('늦은 응답'))
  h.sync.setPaused(true)
  assert.equal(late.signal.aborted, true, '멈추면 진행 중 요청을 취소한다')
  late.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.syncTimers.live().length], [0, 0])
}

// 실패는 알리지 않고 5·10·20·30초 간격으로 다시 묻는다. 401·403·404면 이 화면에서 멈춘다.
{
  const h = harness()
  h.sync.setPaused(false)
  const waits = []
  for (let i = 0; i < 5; i += 1) {
    const request = await h.poll()
    request.reject({ status: 500, code: 'INTERNAL_ERROR' })
    await settle()
    waits.push(h.syncTimers.live().map((timer) => timer.ms))
  }
  assert.deepEqual(waits, [[5000], [10000], [20000], [30000], [30000]])
  const ok = await h.poll()
  ok.resolve()
  await settle()
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [SYNC_INTERVAL])
  assert.deepEqual(h.notices, [])
}
for (const status of [401, 403, 404]) {
  const h = harness()
  h.sync.setPaused(false)
  const request = await h.poll()
  request.reject({ status, code: 'X' })
  await settle()
  assert.equal(h.syncTimers.live().length, 0, String(status))
  h.sync.setPaused(true)
  h.sync.setPaused(false)
  h.sync.setHidden(true)
  h.sync.setHidden(false)
  assert.equal(h.syncTimers.live().length, 0, '다시 이어 가도 요청하지 않는다')
  assert.equal(h.server.loads.length, 1)
  assert.deepEqual(h.notices, [])
}

// 다른 참여자가 배포하면 받은 응답만으로 배포를 기록한다. 저장하지 않은 수정이 있어도 다시 읽기 요청 없이 저장 컨트롤러가
// 응답의 version·배포 정보를 조회 상태에 넣고 저장·편집 마침 기록·배타 작업을 멈추며, 확인도 끝내고, 받은 응답 그대로 캔버스에 넘긴다.
{
  const h = harness({ history: true })
  h.sync.setPaused(false)
  h.type('을 우선 제공합니다', '배포 전 입력 ')
  assert.deepEqual([h.saveTimers.live().length, h.autosave.pendingHistory], [1, true], '저장 예약과 보낼 편집 마침 기록이 있다')
  h.server.otherSaves(retitle('배포 직전 수정'))
  h.server.otherPublishes()
  const request = await h.poll()
  const response = h.server.view()
  request.resolve(response)
  await settle()
  assert.equal(h.server.loads.length, 1, '다시 읽지 않는다')
  assert.equal(h.published.length, 1)
  assert.equal(h.published[0], response, '받은 응답 그대로 캔버스를 다시 만들게 넘긴다')
  assert.deepEqual([h.autosave.enabled, h.autosave.isBusy()], [false, true], '저장 컨트롤러가 꺼진다')
  assert.deepEqual([h.autosave.version, h.autosave.getSnapshot().version], [4, 4])
  assert.deepEqual(h.saved.at(-1), { version: 4, publishedAt: '2026-12-16T10:00:00', publishedBy: OTHER }, '조회 상태가 배포된 문서가 되어 캔버스가 읽기 전용이 된다')
  assert.deepEqual([h.applied.length, h.notices], [0, []])
  assert.ok(h.editor.state.doc.textContent.includes('배포 전 입력'), '편집기를 제자리에서 바꾸지 않는다')
  assert.deepEqual([h.saveTimers.live().length, h.autosave.pendingHistory], [0, false], '저장 예약과 남은 편집 마침 기록을 지운다')

  h.type('을 우선 제공합니다', '배포 뒤 입력 ')
  assert.equal(h.saveTimers.live().length, 0, '배포 뒤 입력은 저장을 예약하지 않는다')
  await h.autosave.flush()
  await h.autosave.retry()
  await h.autosave.finishEditing()
  await assert.rejects(h.autosave.exclusive(async () => assert.fail('배포 뒤에는 배타 작업을 시작하지 않는다')), { code: 'MINUTES_SAVE_REQUIRED' })
  h.autosave.stop()
  await settle()
  assert.deepEqual([h.server.saves.length, h.historyReplies.length], [0, 0], '저장·편집 마침 기록을 보내지 않는다')

  assert.equal(h.syncTimers.live().length, 0, '다음 확인을 예약하지 않는다')
  h.sync.setPaused(true)
  h.sync.setPaused(false)
  h.sync.setHidden(true)
  h.sync.setHidden(false)
  assert.equal(await h.pollNow(), null)
  assert.deepEqual([h.syncTimers.live().length, h.server.loads.length], [0, 1], '다시 이어 가도 확인하지 않는다')
}

// 응답을 받을 때 내 저장이 진행 중이어도 배포를 기록한다. 그 저장이 409 MINUTES_PUBLISHED로 끝나도 다시 보내지 않는다.
{
  const h = harness()
  h.sync.setPaused(false)
  h.server.hold = true
  const request = await h.poll()
  h.type('을 우선 제공합니다', '저장 중 입력 ')
  h.saveTimers.fire()
  await tick()
  assert.equal(h.autosave.inFlight, true)
  h.server.otherPublishes()
  request.resolve()
  await settle()
  assert.deepEqual([h.published.length, h.autosave.enabled], [1, false])
  h.server.held.shift()()
  await settle()
  assert.equal(h.autosave.error?.code, 'MINUTES_PUBLISHED')
  assert.deepEqual([h.server.saves.length, h.saveTimers.live().length, h.server.loads.length], [1, 0, 1])
}

// 저장이 409 MINUTES_PUBLISHED를 받으면 그 자체로 배포를 기록한다. 다시 읽기 전에 저장 컨트롤러를 끄고(읽기 전용) 배포된 문서를 읽는다.
// 그 읽기가 실패해도 읽기 전용으로 남고 저장·기록을 보내지 않는다. 다시 시도는 저장이 아니라 GET만 다시 보내고, 성공하면 배포된 문서를 넘긴다.
{
  const h = harness({ history: true })
  h.type('을 우선 제공합니다', '배포 전 입력 ')
  h.server.otherPublishes()
  await h.saveTimers.fire()
  await h.autosave.pendingCommit
  const recorded = h.autosave.getSnapshot()
  assert.deepEqual([h.server.saves.length, h.server.loads.length], [1, 1], '저장 한 번 뒤 배포된 문서를 읽는다')
  assert.deepEqual([recorded.published, recorded.publishedLoadFailed, recorded.error?.code, h.autosave.enabled, h.autosave.pendingHistory], [true, false, 'MINUTES_PUBLISHED', false, false],
    '다시 읽기 전에 읽기 전용이 되고 남은 편집 마침 기록을 지운다')
  assert.equal(h.saved.length, 0, '409에는 버전·배포 정보가 없으므로 조회 상태를 바꾸지 않는다')
  h.server.loads[0].reject({ status: 500, code: 'INTERNAL_ERROR' })
  await settle()
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.getSnapshot().publishedLoadFailed, h.reloaded.length], [true, true, 0], '읽기가 실패해도 읽기 전용으로 남는다')

  h.type('을 우선 제공합니다', '배포 뒤 입력 ')
  assert.equal(h.saveTimers.live().length, 0, '입력해도 저장을 예약하지 않는다')
  await h.autosave.flush()
  await h.autosave.retry()
  await h.autosave.finishEditing()
  await assert.rejects(h.autosave.exclusive(async () => assert.fail('배포 뒤에는 배타 작업을 시작하지 않는다')), { code: 'MINUTES_SAVE_REQUIRED' })
  await settle()
  assert.deepEqual([h.server.saves.length, h.historyReplies.length, h.server.loads.length], [1, 0, 1], '저장 다시 시도·내보내기는 저장도 기록도 보내지 않는다')
  assert.equal(h.autosave.getSnapshot().published, true)

  const retry = h.autosave.loadPublished()
  assert.equal(h.autosave.loadPublished(), retry, '읽는 중에 다시 누르면 같은 읽기를 기다린다')
  assert.deepEqual([h.server.loads.length, h.server.saves.length, h.autosave.getSnapshot().publishedLoadFailed], [2, 1, false], '다시 시도는 GET만 보내고 실패 알림을 거둔다')
  const view = h.server.view()
  h.server.loads[1].resolve(view)
  await retry
  assert.deepEqual([h.reloaded.length, h.reloaded[0]?.minutes.publishedAt, h.reloaded[0]?.minutes.publishedBy], [1, '2026-12-16T10:00:00', OTHER], '배포된 문서로 캔버스를 다시 만든다')
  assert.equal(h.reloaded[0], view)
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.getSnapshot().publishedLoadFailed], [true, false])
}

// 편집 마침 기록의 409 MINUTES_PUBLISHED도 같다. 배타 작업 안에서 받으면 바로 읽기 전용이 되고, 잠금이 풀린 뒤에 한 번 읽는다.
// 패널 쓰기(의견·답글·삭제·되돌리기)의 409는 useCanvasPanels가 confirmPublished를 불러 같은 길을 간다. 이미 기록한 배포는 다시 읽지 않는다.
{
  const h = harness({ history: true })
  h.autosave.finishEditing()
  h.server.otherPublishes()
  h.historyReplies[0].reject({ status: 409, code: 'MINUTES_PUBLISHED' })
  await settle()
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.enabled, h.server.loads.length], [true, false, 1])
  h.server.loads[0].resolve()
  await settle()
  assert.equal(h.reloaded.length, 1)
  h.autosave.confirmPublished()
  assert.equal(h.server.loads.length, 1, '이미 기록한 배포는 다시 읽지 않는다')

  const locked = harness({ history: true })
  locked.server.otherPublishes()
  let duringLock
  await locked.autosave.exclusive(async () => {
    const pending = locked.autosave.historyPending()
    locked.historyReplies[0].reject({ status: 409, code: 'MINUTES_PUBLISHED' })
    await pending
    duringLock = [locked.autosave.getSnapshot().published, locked.server.loads.length]
  })
  assert.deepEqual([duringLock, locked.server.loads.length], [[true, 0], 1], '잠금 중에도 읽기 전용이 되고, 잠금이 풀린 뒤에 한 번 읽는다')

  const panel = harness()
  panel.autosave.confirmPublished()
  assert.deepEqual([panel.autosave.getSnapshot().published, panel.autosave.enabled, panel.server.loads.length], [true, false, 1])
}

// 내 배포 성공 뒤 다시 읽기가 실패해도 같다. 읽기 전용으로 남고 다시 시도로 GET만 다시 보낸다.
{
  const h = harness()
  h.server.otherPublishes()
  await h.autosave.exclusive(async () => h.autosave.markPublished({ version: 3, publishedAt: h.server.publishedAt, publishedBy: ME }))
  const first = h.autosave.loadPublished()
  h.server.loads[0].reject({ status: 500, code: 'INTERNAL_ERROR' })
  await first
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.getSnapshot().publishedLoadFailed, h.reloaded.length], [true, true, 0])
  const second = h.autosave.loadPublished()
  h.server.loads[1].resolve()
  await second
  assert.deepEqual([h.reloaded.length, h.autosave.getSnapshot().publishedLoadFailed, h.server.saves.length], [1, false, 0])
}

// 배포 순서(publishInOrder): 배포 전에 보낸 편집 마침 기록이 409 MINUTES_PUBLISHED를 받으면 배포를 보내지 않고 잠금을 푼다.
// 잠금이 풀리며 시작된 GET 하나를 기다려 배포 확인으로 끝내고, 그 GET이 실패하면 읽기 전용으로 남아 다시 시도는 GET만 보낸다.
for (const reload of ['succeeds', 'fails']) {
  const h = harness({ history: true })
  h.server.otherPublishes()
  const posts = []
  let done = false
  const publishing = publishInOrder({
    controller: h.autosave, loadLatest: h.server.load,
    publish: (baseVersion) => {
      posts.push(baseVersion)
      return Promise.reject({ status: 500, code: 'INTERNAL_ERROR' })
    },
  }).then((result) => {
    done = true
    return result
  })
  await settle()
  assert.deepEqual([h.historyReplies.length, h.autosave.locked, posts.length], [1, true, 0], `${reload}: 잠금 안에서 남은 편집 마침 기록부터 보낸다`)
  h.historyReplies[0].reject({ status: 409, code: 'MINUTES_PUBLISHED' })
  await settle()
  const recorded = h.autosave.getSnapshot()
  assert.deepEqual([posts.length, h.autosave.locked, h.server.loads.length], [0, false, 1], `${reload}: 배포를 보내지 않고 잠금을 풀어 한 번 읽는다`)
  assert.deepEqual([recorded.published, recorded.publishedLoadFailed, h.autosave.enabled, done], [true, false, false, false], `${reload}: 읽기 전에 읽기 전용이 되고, 배포는 그 읽기를 기다린다`)
  if (reload === 'succeeds') {
    const view = h.server.view()
    h.server.loads[0].resolve(view)
    assert.deepEqual(await publishing, { status: 'published' })
    assert.deepEqual([h.reloaded.length, h.reloaded[0]], [1, view], '배포된 문서로 캔버스를 다시 만든다')
  } else {
    h.server.loads[0].reject({ status: 500, code: 'INTERNAL_ERROR' })
    assert.deepEqual(await publishing, { status: 'published' }, '배포 실패로 알리지 않는다')
    assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.getSnapshot().publishedLoadFailed, h.reloaded.length], [true, true, 0], '읽기 전용으로 남고 다시 시도 알림이 뜬다')
    const retry = h.autosave.loadPublished()
    assert.equal(h.server.loads.length, 2)
    h.server.loads[1].resolve()
    await retry
    assert.deepEqual([h.reloaded.length, h.autosave.getSnapshot().publishedLoadFailed], [1, false])
  }
  await h.autosave.finishEditing()
  h.autosave.stop()
  await settle()
  assert.deepEqual([posts.length, h.server.saves.length, h.historyReplies.length, h.server.loads.length], [0, 0, 1, reload === 'succeeds' ? 1 : 2], `${reload}: 배포·저장·기록을 더 보내지 않고 GET만 보낸다`)
}

// 보통의 배포: 잠금 안에서 남은 수정을 저장하고 편집 마침 기록을 마친 뒤 배포하며, 배포 응답의 버전·배포 정보를 바로 반영하고 한 번 읽는다.
// 배포 요청의 409 충돌은 최신 문서와 함께 stale, 409 MINUTES_PUBLISHED는 배포 확인, 그 밖의 실패는 failed다.
{
  const h = harness({ history: true })
  h.type('을 우선 제공합니다', '배포 전 입력 ')
  const metadata = { version: 4, publishedAt: '2026-12-16T10:00:00', publishedBy: ME }
  const posts = []
  const publishing = publishInOrder({
    controller: h.autosave, loadLatest: h.server.load,
    publish: (baseVersion) => {
      posts.push({ baseVersion, locked: h.autosave.locked, saves: h.server.saves.length })
      h.server.publishedAt = metadata.publishedAt
      h.server.publishedBy = ME
      return Promise.resolve(metadata)
    },
  })
  await settle()
  assert.deepEqual([h.server.saves.length, h.historyReplies.length, posts.length], [1, 1, 0], '저장하고 기록이 끝나기를 기다린다')
  h.historyReplies[0]({ historySaved: true })
  await settle()
  assert.deepEqual(posts, [{ baseVersion: 4, locked: true, saves: 1 }], '잠금 안에서 저장된 버전으로 배포한다')
  assert.deepEqual(h.saved.at(-1), metadata, '배포 응답의 버전·배포 정보를 바로 반영한다')
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.locked, h.server.loads.length], [true, false, 1])
  h.server.loads[0].resolve()
  assert.deepEqual(await publishing, { status: 'published' })
  assert.deepEqual([h.reloaded.length, h.server.loads.length, h.historyReplies.length], [1, 1, 1])

  const conflict = harness()
  conflict.server.otherSaves(retitle('배포 직전 수정'))
  const conflicted = publishInOrder({ controller: conflict.autosave, loadLatest: conflict.server.load, publish: () => Promise.reject({ status: 409, code: 'MINUTES_EDIT_CONFLICT' }) })
  await settle()
  assert.equal(conflict.autosave.locked, true, '최신 문서를 읽는 동안 잠금을 잡고 있다')
  conflict.server.loads[0].resolve()
  const stale = await conflicted
  assert.deepEqual([stale.status, stale.latest.minutes.version, conflict.autosave.getSnapshot().published, conflict.server.loads.length], ['stale', 4, false, 1])

  const raced = harness()
  const racing = publishInOrder({ controller: raced.autosave, loadLatest: raced.server.load, publish: () => Promise.reject({ status: 409, code: 'MINUTES_PUBLISHED' }) })
  await settle()
  assert.deepEqual([raced.autosave.getSnapshot().published, raced.autosave.locked, raced.server.loads.length], [true, false, 1])
  raced.server.loads[0].resolve()
  assert.deepEqual([await racing, raced.reloaded.length, raced.server.loads.length], [{ status: 'published' }, 1, 1])

  const failing = harness()
  const failed = await publishInOrder({ controller: failing.autosave, loadLatest: failing.server.load, publish: () => Promise.reject({ status: 500, code: 'INTERNAL_ERROR' }) })
  assert.deepEqual(failed, { status: 'failed', error: { status: 500, code: 'INTERNAL_ERROR' } })
  assert.deepEqual([failing.autosave.getSnapshot().published, failing.autosave.enabled, failing.autosave.locked, failing.server.loads.length], [false, true, false, 0])
}

// 패널 쓰기(runPanelOperation + exclusiveWrite): 쓰기가 409 MINUTES_PUBLISHED를 받으면 패널에 배포 문구를 남기고, 바쁨을 풀고,
// 잠금이 풀린 뒤 배포를 기록해 한 번 읽는다. 배포를 안 뒤의 쓰기는 보내지 않고 다시 읽지도 않는다.
function panelRunner(controller) {
  const record = { busy: [], errors: [], pending: { current: false } }
  record.run = (operation) => runPanelOperation(operation, {
    controller, pending: record.pending, isMounted: () => true,
    setBusy: (value) => record.busy.push(value), setError: (value) => record.errors.push(value),
    refreshComments: () => assert.fail('의견 목록을 다시 읽지 않는다'), loadHistory: () => assert.fail('히스토리를 다시 읽지 않는다'),
  })
  return record
}
{
  const h = harness()
  const panel = panelRunner(h.autosave)
  const writes = []
  const createComment = (payload) => {
    writes.push({ ...payload, locked: h.autosave.locked })
    return h.server.publishedAt ? Promise.reject({ status: 409, code: 'MINUTES_PUBLISHED' }) : Promise.resolve({ version: h.server.version + 1 })
  }
  h.server.otherPublishes()
  const sent = await panel.run(() => exclusiveWrite(h.autosave, (baseVersion) => createComment({ baseVersion, body: '의견' })))
  assert.equal(sent, false)
  assert.deepEqual([panel.busy, panel.errors, writes], [[true, false], [null, '회의록이 배포되었습니다'], [{ baseVersion: 3, body: '의견', locked: true }]])
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.enabled, h.autosave.locked, panel.pending.current, h.server.loads.length], [true, false, false, false, 1],
    '읽기 전용이 되고 잠금과 바쁨을 풀어 한 번 읽는다')
  h.server.loads[0].resolve()
  await settle()
  assert.equal(h.reloaded.length, 1)
  assert.equal(await panel.run(() => exclusiveWrite(h.autosave, (baseVersion) => createComment({ baseVersion, body: '다시' }))), false)
  assert.deepEqual([writes.length, h.server.loads.length, panel.errors.at(-1)], [1, 1, '회의록이 배포되었습니다'], '배포를 안 뒤의 쓰기는 보내지 않는다')
}

// 패널 쓰기가 진행 중인 저장을 기다리는 사이 편집 마침 기록이 409 MINUTES_PUBLISHED를 받으면, 저장이 늦게 끝나도 쓰기를 보내지 않는다.
// 그 사이 입력해 남은 수정을 저장하지 못한 경우도 배포 문구를 남긴다. 늦게 끝난 저장이 남긴 기록도 보내지 않는다.
for (const typedDuringSave of [false, true]) {
  const h = harness({ history: true })
  const panel = panelRunner(h.autosave)
  h.autosave.finishEditing()
  h.server.hold = true
  h.type('을 우선 제공합니다', '되돌리기 전 입력 ')
  await h.saveTimers.fire()
  if (typedDuringSave) h.type('을 우선 제공합니다', '저장 중 입력 ')
  const writes = []
  const running = panel.run(() => exclusiveWrite(h.autosave, async (baseVersion) => { writes.push(baseVersion) }))
  await settle()
  assert.deepEqual([h.autosave.inFlight, h.autosave.locked, h.historyReplies.length], [true, true, 1])
  h.historyReplies[0].reject({ status: 409, code: 'MINUTES_PUBLISHED' })
  await settle()
  assert.deepEqual([h.autosave.getSnapshot().published, h.autosave.locked, h.server.loads.length], [true, true, 0], `${typedDuringSave}: 잠금 중에 읽기 전용이 되고 읽기는 미룬다`)
  h.server.held.shift()()
  assert.equal(await running, false)
  assert.deepEqual([h.server.saves.length, h.autosave.version, writes], [1, 4, []], `${typedDuringSave}: 늦게 끝난 저장 뒤에도 쓰기를 보내지 않는다`)
  assert.deepEqual([h.autosave.locked, panel.pending.current, panel.errors.at(-1), h.server.loads.length], [false, false, '회의록이 배포되었습니다', 1], `${typedDuringSave}: 잠금을 풀어 한 번 읽는다`)
  h.server.otherPublishes()
  h.server.loads[0].resolve()
  await settle()
  await h.autosave.finishEditing()
  h.autosave.stop()
  await settle()
  assert.deepEqual([h.reloaded.length, h.server.saves.length, h.historyReplies.length, h.server.loads.length], [1, 1, 1, 1], `${typedDuringSave}: 저장·기록을 더 보내지 않는다`)
}

// 배포도 같다. 진행 중인 저장을 기다리는 사이 배포를 알아 그 사이 입력한 수정을 저장하지 못하면, 배포를 보내지 않고 배포 확인으로 끝낸다.
{
  const h = harness({ history: true })
  h.autosave.finishEditing()
  h.server.hold = true
  h.type('을 우선 제공합니다', '배포 전 입력 ')
  await h.saveTimers.fire()
  h.type('을 우선 제공합니다', '저장 중 입력 ')
  const posts = []
  const publishing = publishInOrder({
    controller: h.autosave, loadLatest: h.server.load,
    publish: (baseVersion) => {
      posts.push(baseVersion)
      return Promise.reject({ status: 500, code: 'INTERNAL_ERROR' })
    },
  })
  await settle()
  h.historyReplies[0].reject({ status: 409, code: 'MINUTES_PUBLISHED' })
  await settle()
  h.server.held.shift()()
  await settle()
  assert.deepEqual([posts.length, h.autosave.locked, h.server.loads.length, h.autosave.getSnapshot().published], [0, false, 1, true])
  h.server.loads[0].resolve()
  assert.deepEqual([await publishing, h.reloaded.length, h.server.loads.length], [{ status: 'published' }, 1, 1], '배포 실패로 알리지 않고 한 번 읽는다')
}

// 다른 회의의 응답은 버린다.
{
  const other = harness()
  other.server.otherSaves(retitle('다른 회의'))
  const view = other.server.view()
  assert.equal(other.sync.receive({ ...view, meeting: { meetingId: 2 } }, other.autosave.baseline), 'ignored')
  assert.equal(other.sync.receive({ ...view, meeting: { meetingId: '1' } }, other.autosave.baseline), 'applied', '문자열 ID도 같은 회의로 본다')
}

// 화면 연결: 탭이 숨겨지면 멈추고 보이면 바로 확인한다. 해제하면 수신기를 지우고 진행 중 요청을 취소하며 늦은 응답을 버린다.
{
  const listeners = new Map()
  const fakeDocument = {
    visibilityState: 'visible',
    addEventListener(name, fn) { listeners.set(name, [...(listeners.get(name) ?? []), fn]) },
    removeEventListener(name, fn) { listeners.set(name, (listeners.get(name) ?? []).filter((item) => item !== fn)) },
    emit(name) { for (const fn of listeners.get(name) ?? []) fn() },
    count() { return [...listeners.values()].reduce((sum, list) => sum + list.length, 0) },
  }
  const h = harness()
  const dispose = bindMinutesSync({ controller: h.sync, doc: fakeDocument })
  h.sync.setPaused(false)
  assert.equal(h.syncTimers.live().length, 1)
  fakeDocument.visibilityState = 'hidden'
  fakeDocument.emit('visibilitychange')
  assert.equal(h.syncTimers.live().length, 0)
  fakeDocument.visibilityState = 'visible'
  fakeDocument.emit('visibilitychange')
  assert.deepEqual(h.syncTimers.live().map((timer) => timer.ms), [0])
  const request = await h.poll()
  h.server.otherSaves(retitle('화면을 닫은 뒤'))
  dispose()
  assert.equal(fakeDocument.count(), 0, '등록한 수신기를 지운다')
  assert.equal(request.signal.aborted, true)
  request.resolve()
  await settle()
  assert.deepEqual([h.applied.length, h.syncTimers.live().length], [0, 0])
  h.sync.setPaused(false)
  h.sync.setHidden(false)
  assert.equal(h.syncTimers.live().length, 0, '해제한 뒤에는 다시 시작하지 않는다')

  const hidden = harness()
  fakeDocument.visibilityState = 'hidden'
  const disposeHidden = bindMinutesSync({ controller: hidden.sync, doc: fakeDocument })
  hidden.sync.setPaused(false)
  assert.equal(hidden.syncTimers.live().length, 0, '숨긴 탭에서 연 화면은 요청하지 않는다')
  disposeHidden()
}

console.log('PASS: minutes sync pause rules, in-place document replacement (changed range only, selection/comment draft kept, guard and limit bypass, no update event), clean editor applies newer version and updates controller version/editor line, undo/redo with the real history plugin reverts only local input around a replacement, dirty or composing or diverged editor is not replaced and notifies, notice clears after accepted save, 409 hands over to conflict, same/older versions ignored, responses started before a local save or during a save ignored, serialized polling, due-based resume, hidden tab, remote publication recorded from the received response without a second GET (writes, history, exclusive work and polling stop, also during an in-flight save), 409 MINUTES_PUBLISHED from save/edit history/panel writes recorded before the reload GET (read-only after a failed reload, retry re-runs only the GET, deferred until unlock, no duplicate reload), failed reload after own publish retried by GET, publish sequence (edit history 409 or publication found while waiting for a save sends no publish POST, unlocks and joins one GET, read-only with GET-only retry when it fails; normal publish saves, records history and posts inside the lock and applies the response metadata at once; conflict, publish 409 and failure outcomes), panel writes through the real run/exclusive path (409 recorded with the published message and one GET after unlock, no write once publication is known, also while waiting for a held save, no late edit-history record), other meeting ignored, silent backoff, 401/403/404 stop, unbind cleanup (#20)')

import { EditorState, Selection } from '@tiptap/pm/state'
import { ReplaceStep } from '@tiptap/pm/transform'
import { replaceDocumentMeta } from './documentGuard.js'

function nearSelection(doc, position) {
  return Selection.near(doc.resolve(Math.min(position, doc.content.size)))
}

// 지금 문서를 서버 문서(target)로 바꾸는 변경을 만든다. 두 문서가 같으면 null, 만들 수 없으면 false다.
// 앞뒤가 같은 구간은 두고 달라진 구간만 바꾸므로, 그 밖의 선택·의견 작성 범위·장식 위치가 그대로 따라간다.
// 표 구조 검사(documentGuard)는 건너뛰고, 실행 취소 기록에 넣지 않으며, 편집기의 update 이벤트(자동 저장의 change)를 부르지 않는다.
export function replaceDocumentTransaction(state, target) {
  const current = state.doc
  const start = current.content.findDiffStart(target.content)
  if (start == null) return null
  let { a: endA, b: endB } = current.content.findDiffEnd(target.content)
  const overlap = start - Math.min(endA, endB)
  if (overlap > 0) {
    endA += overlap
    endB += overlap
  }
  let tr = state.tr
  try {
    if (tr.maybeStep(new ReplaceStep(start, endA, target.slice(start, endB))).failed) tr = null
  } catch {
    tr = null
  }
  if (!tr?.doc.eq(target)) {
    // 달라진 구간을 맞춰 넣지 못하면 문서 전체를 바꾸고, 선택은 원래 자리에서 가장 가까운 곳에 둔다.
    tr = state.tr.replaceWith(0, current.content.size, target.content)
    if (!tr.doc.eq(target)) return false
    tr.setSelection(nearSelection(tr.doc, state.selection.from))
  }
  return tr.setMeta(replaceDocumentMeta, true).setMeta('addToHistory', false).setMeta('preventUpdate', true)
}

// 다른 참여자가 저장한 문서를 편집기에 넣는다. 포커스와 스크롤은 건드리지 않는다.
// base는 자동 저장 컨트롤러가 마지막으로 받은 문서다(저장하지 않은 수정이 없을 때만 부르므로 저장 기준과 같다).
// 편집기 문서가 그것과 다르면 컨트롤러가 모르는 수정이 있는 것이라 바꾸지 않는다.
// 결과 status: applied(content는 반영 뒤 편집기 문서), diverged(편집기 문서가 base와 다름), busy(조합 입력 중·편집기 없음), invalid(schema에 맞지 않는 문서).
export function replaceEditorDocument(editor, content, base) {
  if (!editor || editor.isDestroyed || editor.view.composing) return { status: 'busy' }
  let target
  let expected
  try {
    target = editor.schema.nodeFromJSON(content)
  } catch {
    return { status: 'invalid' }
  }
  try {
    expected = editor.schema.nodeFromJSON(base)
  } catch {
    expected = null
  }
  const before = editor.state
  if (!expected || !before.doc.eq(expected)) return { status: 'diverged' }
  const tr = replaceDocumentTransaction(before, target)
  if (tr) editor.view.dispatch(tr)
  if (tr === false || (tr && editor.state === before)) {
    // 문서 제한 검사가 변경을 막았거나 변경을 만들지 못했으면, 최신 내용으로 편집기를 다시 만들 때처럼 검사 없이 상태를 바꾼다.
    editor.view.updateState(EditorState.create({ schema: editor.schema, doc: target, plugins: before.plugins, selection: nearSelection(target, before.selection.from) }))
  }
  return { status: 'applied', content: editor.getJSON() }
}

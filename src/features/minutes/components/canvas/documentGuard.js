import { Extension } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { clampListStart, findNewViolation, measureDocument } from './documentLimits.js'

export const documentGuardKey = new PluginKey('minutesDocumentGuard')
const measured = new WeakMap()
function measure(doc) {
  if (!measured.has(doc)) measured.set(doc, measureDocument(doc))
  return measured.get(doc)
}

export const replaceDocumentMeta = 'minutesReplaceDocument'

export function isHeaderRow(row) {
  return row.childCount > 0 && row.content.content.every((cell) => cell.type.name === 'tableHeader')
}

// 표마다 행을 위에서부터 나열한다. spans는 칸별 병합 크기, shape는 칸 종류까지 더한 구성이다.
export function tableStructure(doc) {
  const tables = []
  doc.descendants((node) => {
    if (node.type.name !== 'table') return true
    tables.push(node.content.content.map((row) => {
      const cells = row.content.content
      return {
        header: isHeaderRow(row),
        spans: cells.map((cell) => `${cell.attrs.colspan}x${cell.attrs.rowspan}`).join(','),
        shape: cells.map((cell) => `${cell.type.name}:${cell.attrs.colspan}x${cell.attrs.rowspan}`).join(','),
      }
    }))
    return false
  })
  return tables
}

function splitHeader(rows) {
  let count = 0
  while (count < rows.length && rows[count].header) count += 1
  return [rows.slice(0, count).map((row) => row.shape).join(';'), rows.slice(count).map((row) => row.shape)]
}

// 행마다 칸 종류와 병합이 그대로인 변경은 통과시키되, 병합 칸이 있는 표의 행 변경은 rewritesMergedTableRows가 따로 막는다. 그 밖에는 병합 칸이 없는 표에서 머리 행은 그대로 두고
// 본문 행을 같은 칸 구성으로 더하거나 지우거나 옮긴 경우만 허용하며, 본문 행은 한 줄 이상 남아야 한다.
// 표·열 추가와 삭제, 머리 행 변경(머리 칸·본문 칸 바꾸기 포함), 병합·분할은 막는다.
export function allowedTableChange(before, after) {
  if (before.length !== after.length) return false
  return before.every((rows, index) => {
    const next = after[index]
    if (rows.map((row) => row.shape).join(';') === next.map((row) => row.shape).join(';')) return true
    const [header, body] = splitHeader(rows)
    const [nextHeader, nextBody] = splitHeader(next)
    if (header !== nextHeader || nextBody.length === 0) return false
    const shape = body[0] ?? nextBody[0]
    const columns = shape.split(',').length
    return [...rows, ...next].every((row) => row.spans.split(',').every((span) => span === '1x1') && row.spans.split(',').length === columns)
      && [...body, ...nextBody].every((value) => value === shape)
  })
}

// 병합 칸이 있는 표의 행이 변경 뒤에도 같은 자리에서 이어지는지 본다. 행이 지워지거나 다시 쓰이거나 순서가 바뀌면 true다.
// 행 안쪽 두 점이 변경 매핑에서 지워지지 않고 행 안으로 옮겨지면 행은 그대로이며, 칸 안의 글·표시 편집은 여기에 걸리지 않는다.
export function rewritesMergedTableRows(tr) {
  let rewritten = false
  tr.before.descendants((node, pos) => {
    if (rewritten || node.type.name !== 'table') return !rewritten
    let merged = false
    node.descendants((child) => {
      if (child.type.name === 'tableCell' || child.type.name === 'tableHeader') {
        if (child.attrs.colspan !== 1 || child.attrs.rowspan !== 1) merged = true
        return false
      }
      return true
    })
    if (!merged) return false
    let last = -1
    node.forEach((row, offset) => {
      if (rewritten) return
      const start = tr.mapping.mapResult(pos + 1 + offset + 1, 1)
      const end = tr.mapping.mapResult(pos + 1 + offset + row.nodeSize - 1, -1)
      if (start.deleted || end.deleted || start.pos <= last || end.pos < start.pos) rewritten = true
      else if (tr.doc.resolve(start.pos).parent.type.name !== 'tableRow' || tr.doc.resolve(end.pos).parent.type.name !== 'tableRow') rewritten = true
      else last = end.pos
    })
    return false
  })
  return rewritten
}

export function fixOrderedListStarts(newState) {
  let tr = null
  newState.doc.descendants((node, pos) => {
    if (node.type.name !== 'orderedList') return
    const start = clampListStart(node.attrs.start)
    if (start === node.attrs.start) return
    tr ??= newState.tr
    tr.setNodeMarkup(pos, undefined, { ...node.attrs, start })
  })
  return tr
}

export function createDocumentGuardPlugin(onLimit) {
  return new Plugin({
    key: documentGuardKey,
    filterTransaction(tr, state) {
      if (!tr.docChanged) return true
      if (!tr.getMeta(replaceDocumentMeta)
        && (!allowedTableChange(tableStructure(state.doc), tableStructure(tr.doc)) || rewritesMergedTableRows(tr))) return false
      const violation = findNewViolation(measure(state.doc), measure(tr.doc))
      if (!violation) return true
      onLimit?.(violation)
      return false
    },
    appendTransaction(transactions, oldState, newState) {
      if (!transactions.some((tr) => tr.docChanged)) return null
      return fixOrderedListStarts(newState)
    },
  })
}

const DocumentGuard = Extension.create({
  name: 'minutesDocumentGuard',
  addOptions() { return { onLimit: null } },
  addProseMirrorPlugins() { return [createDocumentGuardPlugin((kind) => this.options.onLimit?.(kind))] },
})

export default DocumentGuard

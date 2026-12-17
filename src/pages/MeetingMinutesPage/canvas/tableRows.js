import { Selection } from '@tiptap/pm/state'
import { isHeaderRow } from './documentGuard.js'

// 커서가 있는 표 행과 그 표에서 할 수 있는 행 작업을 찾는다. 표 밖이거나 머리 행이면 null이다.
// 병합 칸이 있는 표는 문서 보호가 행 수 변경과 순서 바꾸기를 막으므로 버튼도 끈다.
export function currentTableRow(state) {
  const { $from } = state.selection
  for (let depth = $from.depth; depth > 1; depth -= 1) {
    if ($from.node(depth).type.name !== 'tableRow') continue
    const table = $from.node(depth - 1)
    const index = $from.index(depth - 1)
    let headerRows = 0
    while (headerRows < table.childCount && isHeaderRow(table.child(headerRows))) headerRows += 1
    if (index < headerRows) return null
    let unmerged = true
    table.descendants((node) => {
      if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
        if (node.attrs.colspan !== 1 || node.attrs.rowspan !== 1) unmerged = false
        return false
      }
      return true
    })
    return {
      rowStart: $from.before(depth),
      offset: $from.pos - $from.before(depth),
      index,
      canAdd: unmerged,
      canDelete: unmerged && table.childCount - headerRows > 1,
      canMoveUp: unmerged && index > headerRows,
      canMoveDown: unmerged && index < table.childCount - 1,
    }
  }
  return null
}

// 지금 행 아래에 같은 칸 구성의 빈 행을 넣고 커서를 새 행 첫 칸으로 옮긴다.
export function addTableRowBelow(editor) {
  const row = currentTableRow(editor.state)
  if (!row?.canAdd) return false
  const rowSize = editor.state.doc.nodeAt(row.rowStart).nodeSize
  return editor.chain().focus().addRowAfter().command(({ tr }) => {
    tr.setSelection(Selection.near(tr.doc.resolve(row.rowStart + rowSize + 1)))
    return true
  }).scrollIntoView().run()
}

export function deleteTableRow(editor) {
  const row = currentTableRow(editor.state)
  if (!row?.canDelete) return false
  return editor.chain().focus().deleteRow().scrollIntoView().run()
}

// 바로 위(-1)나 아래(1) 본문 행과 자리를 바꾸고, 커서는 옮긴 행의 같은 자리에 둔다.
export function moveTableRow(editor, direction) {
  const row = currentTableRow(editor.state)
  if (!row || !(direction < 0 ? row.canMoveUp : row.canMoveDown)) return false
  return editor.chain().focus().command(({ tr }) => {
    const current = tr.doc.nodeAt(row.rowStart)
    const $row = tr.doc.resolve(row.rowStart)
    const neighbor = $row.parent.child(row.index + direction)
    const from = direction < 0 ? row.rowStart - neighbor.nodeSize : row.rowStart
    const to = from + current.nodeSize + neighbor.nodeSize
    tr.replaceWith(from, to, direction < 0 ? [current, neighbor] : [neighbor, current])
    const movedStart = direction < 0 ? from : from + neighbor.nodeSize
    tr.setSelection(Selection.near(tr.doc.resolve(movedStart + row.offset)))
    return true
  }).scrollIntoView().run()
}

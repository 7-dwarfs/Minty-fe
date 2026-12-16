import { diffArrays, diffWords } from 'diff'

const cellSeparator = ' | '

function textOf(node) {
  if (node.type === 'text') return node.text
  if (node.type === 'hardBreak') return '\n'
  if (node.type === 'horizontalRule') return '────────'
  if (node.type === 'tableRow') return (node.content ?? []).map(textOf).join(cellSeparator)
  return (node.content ?? []).map(textOf).join('')
}

export function revisionBlocks(document) {
  const blocks = []
  function walk(node, context = {}, position = 0) {
    if (['bulletList', 'orderedList', 'taskList', 'blockquote'].includes(node.type)) {
      node.content?.forEach((child, index) => walk(child, { ...context, container: node.type, ...node.attrs }, index))
    } else if (['listItem', 'taskItem'].includes(node.type)) {
      const own = { ...node, content: node.content.filter((child) => !['bulletList', 'orderedList', 'taskList'].includes(child.type)) }
      // 번호는 context에 넣지 않는다. 앞에 항목이 끼면 뒤 항목이 모두 '서식 변경'으로 보이기 때문이다.
      const ordinal = context.container === 'orderedList' ? (context.start ?? 1) + position : null
      blocks.push({ node: own, text: textOf(own), context, ordinal })
      node.content.filter((child) => ['bulletList', 'orderedList', 'taskList'].includes(child.type)).forEach((child) => walk(child))
    } else if (node.type === 'table') {
      node.content?.forEach((row) => blocks.push({ node: row, text: textOf(row), context: { container: 'table' } }))
    } else blocks.push({ node, text: textOf(node), context })
  }
  document?.content?.forEach((node) => walk(node))
  return blocks
}

const highlightColorNames = ['orange', 'blue', 'teal']
function charStyles(node) {
  const styles = []
  function walk(current) {
    if (current.type === 'text' || current.type === 'hardBreak') {
      const types = new Set((current.marks ?? []).map((mark) => mark.type))
      const color = (current.marks ?? []).find((mark) => mark.type === 'highlight')?.attrs?.color
      const style = { bold: types.has('bold'), italic: types.has('italic'), underline: types.has('underline'), strike: types.has('strike'),
        color: highlightColorNames.includes(color) ? color : null }
      for (let index = 0; index < textOf(current).length; index += 1) styles.push(style)
    } else if (current.type === 'tableRow') {
      current.content?.forEach((cell, index) => {
        if (index > 0) for (let gap = 0; gap < cellSeparator.length; gap += 1) styles.push({})
        walk(cell)
      })
    } else current.content?.forEach(walk)
  }
  walk(node)
  return styles
}

function styleRuns(value, styles, start) {
  const runs = []
  for (let index = 0; index < value.length; index += 1) {
    const style = styles[start + index] ?? {}
    const last = runs.at(-1)
    if (last && last.bold === Boolean(style.bold) && last.italic === Boolean(style.italic) && last.underline === Boolean(style.underline)
      && last.strike === Boolean(style.strike) && last.color === (style.color ?? null)) last.value += value[index]
    else runs.push({ value: value[index], bold: Boolean(style.bold), italic: Boolean(style.italic), underline: Boolean(style.underline), strike: Boolean(style.strike), color: style.color ?? null })
  }
  return runs
}

function wordsWithRuns(row) {
  if (!row.before) return [{ value: row.after.text || '빈 블록', added: true, runs: row.after.text ? styleRuns(row.after.text, charStyles(row.after.node), 0) : null }]
  if (!row.after) return [{ value: row.before.text || '빈 블록', removed: true, runs: row.before.text ? styleRuns(row.before.text, charStyles(row.before.node), 0) : null }]
  const oldStyles = charStyles(row.before.node)
  const newStyles = charStyles(row.after.node)
  let oldOffset = 0
  let newOffset = 0
  return diffWords(row.before.text, row.after.text).map((part) => {
    const length = part.value.length
    let runs
    if (part.removed) { runs = styleRuns(part.value, oldStyles, oldOffset); oldOffset += length }
    else if (part.added) { runs = styleRuns(part.value, newStyles, newOffset); newOffset += length }
    else { runs = styleRuns(part.value, newStyles, newOffset); oldOffset += length; newOffset += length }
    return { ...part, runs }
  })
}

function cellWords(before, after) {
  const side = (cell) => cell && { node: cell, text: textOf(cell) }
  const row = { before: side(before), after: side(after) }
  if (!(row.before ?? row.after).text) return row.before && row.after ? [] : [{ value: '', ...(row.before ? { removed: true } : { added: true }), runs: null }]
  return wordsWithRuns(row)
}

function tableCells(row) {
  const beforeCells = row.before?.node.content ?? []
  const afterCells = row.after?.node.content ?? []
  return Array.from({ length: Math.max(beforeCells.length, afterCells.length) }, (_, index) => ({
    header: (afterCells[index] ?? beforeCells[index]).type === 'tableHeader',
    words: cellWords(beforeCells[index], afterCells[index]),
  }))
}

export function buildRevisionDiff(content, previousContent) {
  const before = revisionBlocks(previousContent)
  const after = revisionBlocks(content)
  const chunks = diffArrays(before, after, { comparator: (left, right) => left.text === right.text })
  const rows = []
  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index]
    if (!chunk.added && !chunk.removed) {
      // diffArrays의 동일 구간은 새 값을 돌려주므로 이전 블록을 별도 인덱스로 찾는다.
      const oldOffset = chunks.slice(0, index).filter((item) => !item.added).reduce((sum, item) => sum + item.value.length, 0)
      chunk.value.forEach((block, offset) => rows.push({ before: before[oldOffset + offset], after: block }))
    } else if (chunk.removed && chunks[index + 1]?.added) {
      const additions = chunks[index + 1].value
      for (let offset = 0; offset < Math.max(chunk.value.length, additions.length); offset += 1) rows.push({ before: chunk.value[offset], after: additions[offset] })
      index += 1
    } else chunk.value.forEach((block) => rows.push(chunk.added ? { after: block } : { before: block }))
  }
  return rows.map((row) => {
    const words = wordsWithRuns(row)
    const kind = !row.before ? 'added' : !row.after ? 'removed' : words.some((word) => word.added || word.removed) ? 'changed' : 'same'
    const cells = (row.after ?? row.before).node.type === 'tableRow' ? tableCells(row) : null
    return { ...row, kind, words, cells }
  })
}

import { MAX_BYTES, MAX_DEPTH, MAX_LIST_START, MAX_NODES, MAX_TEXT_LENGTH, utf8Length } from '../../src/features/minutes/components/canvas/documentLimits.js'

const text = (value, marks) => ({ type: 'text', text: value, ...(marks ? { marks } : {}) })
const paragraph = (value) => ({ type: 'paragraph', content: [text(value)] })
const cell = (type, value) => ({ type, attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [paragraph(value)] })
const heading = (value) => ({ type: 'heading', attrs: { level: 2 }, content: [text(value)] })

export const minutesDocument = {
  type: 'doc',
  content: [
    heading('핵심 요약'),
    { type: 'paragraph', content: [
      text('서비스 첫 출시에서는 '),
      text('회의 예약과 AI 회의록 열람', [{ type: 'highlight', attrs: { color: 'orange' } }]),
      text('을 우선 제공합니다. 이번 주 사용성 점검 결과를 바탕으로 안내 문구와 화면을 개선합니다.'),
    ] },
    heading('주요 결정 사항'),
    { type: 'orderedList', attrs: { start: 1 }, content: [
      '첫 출시 범위는 회의 예약과 AI 회의록 열람으로 확정합니다.',
      '회의록은 핵심 요약, 주요 결정 사항, 실행 과제 순서로 제공합니다.',
      '다음 회의에서 실행 과제의 진행 상황을 확인합니다.',
    ].map((value) => ({ type: 'listItem', content: [paragraph(value)] })) },
    heading('실행 과제'),
    { type: 'table', content: [
      ['과제', '담당자', '기한'].map((value) => cell('tableHeader', value)),
      ['회의 예약 화면 사용성 점검 결과 정리', '김철수', '12월 18일'].map((value) => cell('tableCell', value)),
      ['회의록 안내 문구 검토', '이영희', '미정'].map((value) => cell('tableCell', value)),
      ['출시 전 전체 흐름 최종 점검', '미정', '12월 20일'].map((value) => cell('tableCell', value)),
    ].map((cells) => ({ type: 'tableRow', content: cells })) },
  ],
}

const colors = ['orange', 'blue', 'teal']
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const blocks = ['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'blockquote', 'horizontalRule', 'table']
const inline = ['text', 'hardBreak']
const childTypes = {
  paragraph: inline, heading: inline, bulletList: ['listItem'], orderedList: ['listItem'], taskList: ['taskItem'],
  doc: blocks, blockquote: blocks, listItem: blocks, taskItem: blocks,
  table: ['tableRow'], tableRow: ['tableHeader', 'tableCell'], tableHeader: blocks, tableCell: blocks,
}
const cellAttrs = ['colspan', 'rowspan', 'colwidth']
const attrFields = { heading: ['level'], orderedList: ['start', 'type'], taskItem: ['checked'], tableHeader: cellAttrs, tableCell: cellAttrs, highlight: ['color'], comment: ['commentId'] }
const simpleMarks = ['bold', 'italic', 'strike', 'underline']
const requiredContent = ['doc', 'bulletList', 'orderedList', 'taskList', 'blockquote', 'listItem', 'taskItem', 'table', 'tableRow']
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const has = (value, key) => Object.hasOwn(value, key)
const onlyFields = (value, keys) => Object.keys(value).every((key) => keys.includes(key))
const integerAtLeast = (value, minimum) => Number.isInteger(value) && value <= MAX_LIST_START && value >= minimum

export function sameMinutesDocument(left, right) {
  if (left === right) return true
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object' || Array.isArray(left) !== Array.isArray(right)) return false
  const keys = Object.keys(left)
  return keys.length === Object.keys(right).length && keys.every((key) => Object.hasOwn(right, key) && sameMinutesDocument(left[key], right[key]))
}

export function validMinutesDocument(content) {
  if (!isObject(content) || content.type !== 'doc') return false
  let count = 0
  const attrsValid = (owner, type) => {
    if (!has(owner, 'attrs')) return true
    return isObject(owner.attrs) && onlyFields(owner.attrs, attrFields[type] ?? [])
  }
  function validMark(mark) {
    const type = isObject(mark) && typeof mark.type === 'string' ? mark.type : ''
    if (!isObject(mark) || !(simpleMarks.includes(type) || type === 'highlight' || type === 'comment')) return false
    if (!onlyFields(mark, ['type', 'attrs']) || !attrsValid(mark, type)) return false
    const attrs = mark.attrs ?? {}
    if (type === 'highlight') return typeof attrs.color === 'string' && colors.includes(attrs.color)
    if (type === 'comment') return typeof attrs.commentId === 'string' && uuid.test(attrs.commentId)
    return true
  }
  function validNode(node, parent, depth) {
    count += 1
    if (depth > MAX_DEPTH || count > MAX_NODES || !isObject(node) || typeof node.type !== 'string') return false
    const type = node.type
    const allowed = parent === null ? ['doc'] : childTypes[parent] ?? []
    if (!allowed.includes(type)) return false
    const fields = type === 'text' ? ['type', 'text', 'marks'] : type === 'hardBreak' ? ['type', 'marks'] : ['type', 'content', 'attrs']
    if (!onlyFields(node, fields) || !attrsValid(node, type)) return false
    const attrs = node.attrs ?? {}
    if (type === 'heading' && !(integerAtLeast(attrs.level, 1) && attrs.level <= 3)) return false
    if (type === 'orderedList') {
      if (has(attrs, 'start') && !integerAtLeast(attrs.start, 1)) return false
      if (has(attrs, 'type') && attrs.type !== null) return false
    }
    if (type === 'tableHeader' || type === 'tableCell') {
      if ((has(attrs, 'colspan') && !integerAtLeast(attrs.colspan, 1)) || (has(attrs, 'rowspan') && !integerAtLeast(attrs.rowspan, 1))) return false
      if (has(attrs, 'colwidth') && attrs.colwidth !== null && !(Array.isArray(attrs.colwidth) && attrs.colwidth.every((width) => integerAtLeast(width, 1)))) return false
    }
    if (type === 'taskItem' && typeof attrs.checked !== 'boolean') return false
    if (type === 'text' && (typeof node.text !== 'string' || node.text.length === 0 || node.text.length > MAX_TEXT_LENGTH)) return false
    if (has(node, 'marks') && (!Array.isArray(node.marks) || !node.marks.every(validMark))) return false
    if (has(node, 'content') && !Array.isArray(node.content)) return false
    const children = node.content ?? []
    if (requiredContent.includes(type) && children.length === 0) return false
    if (['text', 'hardBreak', 'horizontalRule'].includes(type) && children.length > 0) return false
    if ((type === 'listItem' || type === 'taskItem') && children[0]?.type !== 'paragraph') return false
    return children.every((child) => validNode(child, type, depth + 1))
  }
  if (!validNode(content, null, 1)) return false
  return utf8Length(content) <= MAX_BYTES
}

// 서버 MinutesContentValidator의 문서 제한과 같은 값이다. 서버 값을 바꾸면 여기도 바꾼다.
export const MAX_TEXT_LENGTH = 10000
export const MAX_DEPTH = 20
export const MAX_NODES = 5000
export const MAX_BYTES = 512 * 1024
export const MIN_LIST_START = 1
export const MAX_LIST_START = 2147483647

export const limitMessages = {
  text: '같은 서식으로 이어지는 글은 10,000자까지 쓸 수 있습니다. 문단을 나누어 입력해 주세요.',
  depth: '목록과 인용은 20단계보다 깊게 겹칠 수 없습니다.',
  nodes: '문서가 너무 커서 더 추가할 수 없습니다. 문단·목록 항목은 5,000개까지 만들 수 있습니다.',
  size: '문서가 저장 한도(512KB)를 넘어 저장하지 못했습니다. 내용을 줄이면 다시 저장됩니다.',
}

export function measureDocument(doc) {
  let maxText = 0
  let maxDepth = 0
  let nodes = 0
  let excess = 0
  function visit(node, depth) {
    nodes += 1
    if (depth > maxDepth) maxDepth = depth
    if (node.isText) {
      if (node.text.length > maxText) maxText = node.text.length
      if (node.text.length > MAX_TEXT_LENGTH) excess += node.text.length - MAX_TEXT_LENGTH
    }
    node.forEach((child) => visit(child, depth + 1))
  }
  visit(doc, 1)
  return { text: maxText, depth: maxDepth, nodes, excess }
}

const limits = { text: MAX_TEXT_LENGTH, depth: MAX_DEPTH, nodes: MAX_NODES }
const keys = ['text', 'depth', 'nodes']

export function exceededLimits(measure) {
  return keys.filter((key) => measure[key] > limits[key])
}

export function findNewViolation(before, after) {
  if (exceededLimits(before).length === 0) return keys.find((key) => after[key] > limits[key]) ?? null
  if (after.excess > before.excess) return 'text'
  if (after.depth > before.depth) return 'depth'
  if (after.nodes > before.nodes) return 'nodes'
  return null
}

export function utf8Length(value) {
  return new TextEncoder().encode(JSON.stringify(value)).length
}

export function exceedsSizeLimit(content) {
  return utf8Length(content) > MAX_BYTES
}

export function clampListStart(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return MIN_LIST_START
  const whole = Math.floor(value)
  if (whole < MIN_LIST_START) return MIN_LIST_START
  if (whole > MAX_LIST_START) return MAX_LIST_START
  return whole
}

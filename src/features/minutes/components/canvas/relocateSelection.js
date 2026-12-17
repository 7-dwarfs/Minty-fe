const LEAF = '￼'

function textblocks(doc) {
  const blocks = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    blocks.push({ node, pos })
    return false
  })
  return blocks
}

export default function relocateSelection(oldDoc, range, newDoc) {
  if (!range || range.from >= range.to) return null
  const $from = oldDoc.resolve(range.from)
  const $to = oldDoc.resolve(range.to)
  if (!$from.parent.isTextblock || $from.parent !== $to.parent) return null
  const text = oldDoc.textBetween(range.from, range.to, '', LEAF)
  if (!text.trim()) return null
  const order = textblocks(oldDoc).findIndex((block) => block.pos === $from.before())
  const offset = range.from - $from.start()
  const found = []
  textblocks(newDoc).forEach(({ node, pos }, blockOrder) => {
    const content = node.textBetween(0, node.content.size, '', LEAF)
    for (let at = content.indexOf(text); at !== -1; at = content.indexOf(text, at + 1)) {
      found.push({ from: pos + 1 + at, to: pos + 1 + at + text.length, order: blockOrder, offset: at })
    }
  })
  if (found.length === 1) return { from: found[0].from, to: found[0].to }
  const same = found.filter((item) => item.order === order && item.offset === offset)
  return same.length === 1 ? { from: same[0].from, to: same[0].to } : null
}

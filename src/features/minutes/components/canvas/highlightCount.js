export function countHighlights(doc) {
  if (!doc) return 0
  let count = 0
  doc.descendants((node) => {
    if (!node.isTextblock) return true
    let run = null
    node.forEach((child) => {
      const color = child.marks.find((mark) => mark.type.name === 'highlight')?.attrs.color ?? null
      if (color == null) run = null
      else if (color !== run) { count += 1; run = color }
    })
    return false
  })
  return count
}

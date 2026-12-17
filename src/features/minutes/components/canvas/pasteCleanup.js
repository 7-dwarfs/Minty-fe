import { Fragment, Slice } from '@tiptap/pm/model'
import { highlightColors } from './canvasExtensions.js'

export function cleanPastedSlice(slice, allowedCommentIds) {
  function clean(fragment) {
    const nodes = []
    fragment.forEach((node) => {
      const marks = node.marks.filter((mark) => {
        if (mark.type.name === 'comment') return allowedCommentIds.has(mark.attrs.commentId)
        if (mark.type.name === 'highlight') return highlightColors.includes(mark.attrs.color)
        return true
      })
      nodes.push((node.isLeaf ? node : node.copy(clean(node.content))).mark(marks))
    })
    return Fragment.fromArray(nodes)
  }
  return new Slice(clean(slice.content), slice.openStart, slice.openEnd)
}

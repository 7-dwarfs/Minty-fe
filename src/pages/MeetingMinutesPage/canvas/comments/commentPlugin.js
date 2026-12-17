import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export const commentPluginKey = new PluginKey('minutesComments')

export function createCommentPlugin(onSelect) {
  return new Plugin({
    key: commentPluginKey,
    state: {
      init: () => ({ counts: new Map(), selectedId: null, draft: null, draftVisible: true }),
      apply(tr, previous) {
        const next = { ...previous, ...tr.getMeta(commentPluginKey) }
        if (previous.draft && !tr.getMeta(commentPluginKey)?.draft && tr.docChanged) {
          const from = tr.mapping.map(previous.draft.from, 1)
          const to = tr.mapping.map(previous.draft.to, -1)
          next.draft = from < to ? { from, to } : null
        }
        return next
      },
    },
    props: {
      decorations(state) {
        const { counts, selectedId, draft, draftVisible } = commentPluginKey.getState(state)
        const decorations = []
        state.doc.descendants((node, pos) => {
          if (!node.isInline) return
          node.marks.forEach((mark) => {
            const id = mark.attrs.commentId
            if (mark.type.name !== 'comment' || !counts.has(id)) return
            decorations.push(Decoration.inline(pos, pos + node.nodeSize, {
              class: `minutes-comment${id === selectedId ? ' minutes-comment-selected' : ''}`,
              'data-open-comment': id,
            }))
          })
        })
        commentPositions(state.doc).forEach((range, id) => {
          if (!counts.has(id)) return
          decorations.push(Decoration.widget(range.to, () => {
            const badge = document.createElement('button')
            badge.type = 'button'
            badge.className = 'minutes-comment-count'
            badge.setAttribute('data-open-comment', id)
            badge.setAttribute('aria-label', `의견 ${counts.get(id)}개 보기`)
            badge.contentEditable = 'false'
            const icon = document.createElement('span')
            icon.className = 'minutes-comment-count-icon'
            icon.setAttribute('aria-hidden', 'true')
            icon.textContent = 'chat_bubble'
            badge.append(icon, String(counts.get(id)))
            return badge
          }, { side: 1, key: `comment-count-${id}-${counts.get(id)}` }))
        })
        if (draftVisible && draft && draft.from < draft.to) decorations.push(Decoration.inline(draft.from, draft.to, { class: 'minutes-comment-draft' }))
        return DecorationSet.create(state.doc, decorations)
      },
      handleDOMEvents: {
        click(view, event) {
          const target = event.target.closest?.('[data-open-comment]')
          if (!target) return false
          onSelect?.(target.getAttribute('data-open-comment'))
          return true
        },
      },
    },
  })
}

export function setCommentDisplay(editor, data) {
  if (editor && !editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(commentPluginKey, data).setMeta('addToHistory', false))
}

export function commentPositions(doc) {
  const positions = new Map()
  doc.descendants((node, pos) => node.marks.forEach((mark) => {
    if (mark.type.name !== 'comment') return
    const id = mark.attrs.commentId
    const current = positions.get(id)
    positions.set(id, { from: current?.from ?? pos, to: pos + node.nodeSize })
  }))
  return positions
}

export function stripUnknownCommentJson(content, allowed) {
  const clean = structuredClone(content)
  let changed = false
  function walk(node) {
    if (node.marks) {
      const marks = node.marks.filter((mark) => mark.type !== 'comment' || allowed.has(mark.attrs.commentId))
      if (marks.length !== node.marks.length) { node.marks = marks; changed = true }
    }
    node.content?.forEach(walk)
  }
  walk(clean)
  return changed ? clean : null
}

export function removeUnknownCommentMarks(editor, allowed) {
  const tr = editor.state.tr
  tr.doc.descendants((node, pos) => node.marks.forEach((mark) => {
    if (mark.type.name === 'comment' && !allowed.has(mark.attrs.commentId)) tr.removeMark(pos, pos + node.nodeSize, mark)
  }))
  if (tr.docChanged) editor.view.dispatch(tr.setMeta('addToHistory', false))
}

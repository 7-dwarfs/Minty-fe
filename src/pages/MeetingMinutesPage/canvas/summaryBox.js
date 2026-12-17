import { Extension } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export const summaryBoxKey = new PluginKey('minutesSummaryBox')

function summaryRange(doc) {
  const first = doc.firstChild
  const second = first && doc.maybeChild(1)
  if (first?.type.name !== 'heading' || second?.type.name !== 'paragraph') return null
  return { from: first.nodeSize, to: first.nodeSize + second.nodeSize }
}

const SummaryBox = Extension.create({
  name: 'summaryBox',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: summaryBoxKey,
      state: {
        init: () => ({ focused: false }),
        apply: (tr, previous) => ({ ...previous, ...tr.getMeta(summaryBoxKey) }),
      },
      props: {
        decorations(state) {
          const range = summaryRange(state.doc)
          if (!range) return DecorationSet.empty
          const { focused } = summaryBoxKey.getState(state)
          const { from, to } = state.selection
          const editing = focused && from >= range.from && to <= range.to
          const decorations = [Decoration.node(range.from, range.to, { class: editing ? 'minutes-summary minutes-summary-editing' : 'minutes-summary' })]
          if (editing) {
            decorations.push(Decoration.widget(range.to, () => {
              const hint = document.createElement('p')
              hint.className = 'minutes-summary-hint'
              hint.contentEditable = 'false'
              const icon = document.createElement('span')
              icon.className = 'minutes-summary-hint-icon'
              icon.setAttribute('aria-hidden', 'true')
              icon.textContent = 'edit'
              hint.append(icon, '편집 중 · 입력한 내용은 자동 저장돼요')
              return hint
            }, { side: 1, key: 'summary-hint' }))
          }
          return DecorationSet.create(state.doc, decorations)
        },
        handleDOMEvents: {
          focus: (view) => { view.dispatch(view.state.tr.setMeta(summaryBoxKey, { focused: true })); return false },
          blur: (view) => { view.dispatch(view.state.tr.setMeta(summaryBoxKey, { focused: false })); return false },
        },
      },
    })]
  },
})

export default SummaryBox

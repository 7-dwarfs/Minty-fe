import { Plugin, PluginKey } from '@tiptap/pm/state'
import { ReplaceStep, ReplaceAroundStep } from '@tiptap/pm/transform'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { partitionPeers, peerColor } from './presenceModel.js'

export const presencePluginKey = new PluginKey('minutesPresence')
const VISIBLE_NAMES = 2

export function buildPresenceTag(peers, doc = document) {
  const tag = doc.createElement('span')
  tag.className = 'minutes-presence-tag'
  tag.contentEditable = 'false'
  tag.setAttribute('aria-hidden', 'true')
  const pill = (label, color) => {
    const element = doc.createElement('span')
    element.className = 'minutes-presence-pill'
    if (color) {
      const dot = doc.createElement('span')
      dot.className = 'minutes-presence-dot'
      dot.style.background = color
      element.append(dot)
    }
    const name = doc.createElement('span')
    name.className = 'minutes-presence-name'
    name.append(doc.createTextNode(label))
    element.append(name)
    return element
  }
  peers.slice(0, VISIBLE_NAMES).forEach((peer) => tag.append(pill(peer.name, peerColor(peer.participantId))))
  if (peers.length > VISIBLE_NAMES) tag.append(pill(`+${peers.length - VISIBLE_NAMES}`))
  return tag
}

const structures = new WeakMap()
function structureOf(doc) {
  if (!structures.has(doc)) {
    const types = []
    doc.descendants((node) => {
      if (!node.isTextblock) return true
      types.push(node.type.name)
      return false
    })
    structures.set(doc, { count: types.length, signature: types.join('|') })
  }
  return structures.get(doc)
}

function stepChangesStructure(step, docBefore) {
  if (step instanceof ReplaceAroundStep) return true
  if (!(step instanceof ReplaceStep)) return false
  const { content, openStart, openEnd } = step.slice
  let blockInserted = openStart > 0 || openEnd > 0
  content.descendants((node) => { if (!node.isInline) blockInserted = true })
  if (blockInserted) return true
  const $from = docBefore.resolve(step.from)
  return !($from.parent.isTextblock && $from.sameParent(docBefore.resolve(step.to)))
}

export function textblockStructureChanged(tr) {
  return tr.steps.some((step, index) => stepChangesStructure(step, tr.docs[index]))
    || structureOf(tr.before).signature !== structureOf(tr.doc).signature
}

export function isExact(state) {
  return !(presencePluginKey.getState(state)?.shifted)
}

export function presenceDecorations(doc, { peers, version, shifted = false }) {
  if (peers.length === 0) return DecorationSet.empty
  const { anchored } = partitionPeers(peers, version, structureOf(doc).count, !shifted)
  if (anchored.size === 0) return DecorationSet.empty
  const decorations = []
  let ordinal = 0
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    const group = anchored.get(ordinal)
    ordinal += 1
    if (!group) return false
    const color = peerColor(group[0].participantId)
    decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: 'minutes-presence-block', style: `--presence-color: ${color}` }))
    decorations.push(Decoration.widget(pos + node.nodeSize - 1, () => buildPresenceTag(group), {
      side: 1, ignoreSelection: true, stopEvent: () => true,
      key: `presence-${group.map((peer) => `${peer.participantId}:${peer.name}`).join('|')}`,
    }))
    return false
  })
  return DecorationSet.create(doc, decorations)
}

export function createPresencePlugin() {
  return new Plugin({
    key: presencePluginKey,
    state: {
      init: () => ({ peers: [], version: 0, shifted: false }),
      apply(tr, previous) {
        const meta = tr.getMeta(presencePluginKey)
        let next = previous
        if (tr.docChanged && !next.shifted && textblockStructureChanged(tr)) next = { ...next, shifted: true }
        if (!meta) return next
        return { ...next, ...meta, shifted: meta.dirty === false ? false : next.shifted }
      },
    },
    props: {
      decorations(state) {
        return presenceDecorations(state.doc, presencePluginKey.getState(state))
      },
    },
  })
}

export function setPresenceDisplay(editor, data) {
  if (!editor || editor.isDestroyed) return
  editor.view.dispatch(editor.state.tr.setMeta(presencePluginKey, data).setMeta('addToHistory', false))
}

import { selectionBlockIndex } from './presenceModel.js'
import { isExact } from './presencePlugin.js'

export default function bindPresence({ editor, controller, doc = document, win = window }) {
  const sync = () => controller.setBlock(editor.view.hasFocus() ? selectionBlockIndex(editor.state) : null)
  let exact = isExact(editor.state)
  const resync = () => {
    const now = isExact(editor.state)
    if (now === exact) return
    exact = now
    sync()
    controller.refresh()
  }
  const release = () => controller.setBlock(null)
  const applyVisibility = () => {
    if (doc.hidden) controller.stop()
    else controller.start()
  }
  const stopOnPageHide = () => controller.stop()
  editor.on('focus', sync)
  editor.on('selectionUpdate', sync)
  editor.on('update', sync)
  editor.on('blur', release)
  editor.on('transaction', resync)
  doc.addEventListener('visibilitychange', applyVisibility)
  win.addEventListener('pagehide', stopOnPageHide)
  if (!doc.hidden) controller.start()
  if (editor.view.hasFocus()) sync()
  return () => {
    editor.off('focus', sync)
    editor.off('selectionUpdate', sync)
    editor.off('update', sync)
    editor.off('blur', release)
    editor.off('transaction', resync)
    doc.removeEventListener('visibilitychange', applyVisibility)
    win.removeEventListener('pagehide', stopOnPageHide)
    controller.stop()
  }
}

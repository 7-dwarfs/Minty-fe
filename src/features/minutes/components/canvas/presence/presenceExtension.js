import { Extension } from '@tiptap/react'
import { createPresencePlugin } from './presencePlugin.js'

const Presence = Extension.create({
  name: 'minutesPresence',
  addProseMirrorPlugins() { return [createPresencePlugin()] },
})

export default Presence

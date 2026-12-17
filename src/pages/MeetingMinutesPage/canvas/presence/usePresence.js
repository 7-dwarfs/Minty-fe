import { useEffect, useRef, useState } from 'react'
import { reportMinutesPresence } from '../../../../api/minutesApi.js'
import PresenceController from './PresenceController.js'
import bindPresence from './bindPresence.js'
import { createSessionId } from './presenceModel.js'
import { isExact, setPresenceDisplay } from './presencePlugin.js'

const NO_PEERS = []
const usesMock = import.meta.env.VITE_USE_MOCK === 'true'

export default function usePresence({ meetingId, editor, enabled, version, dirty }) {
  const [received, setReceived] = useState([])
  const versionRef = useRef(version)
  const active = Boolean(editor && enabled && !usesMock)
  const peers = active ? received : NO_PEERS

  useEffect(() => {
    versionRef.current = version
  }, [version])

  useEffect(() => {
    if (!editor || !enabled || usesMock) return undefined
    const controller = new PresenceController({
      sessionId: createSessionId(),
      send: (payload, options) => reportMinutesPresence(meetingId, payload, options),
      getVersion: () => versionRef.current,
      onPeers: setReceived,
      isExact: () => isExact(editor.state),
    })
    return bindPresence({ editor, controller })
  }, [editor, enabled, meetingId])

  useEffect(() => {
    setPresenceDisplay(editor, { peers, version, dirty })
  }, [editor, peers, version, dirty])

  return peers
}

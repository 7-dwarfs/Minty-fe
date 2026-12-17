import { useEffect, useRef, useState } from 'react'
import { getMeetingMinutes } from '../../../api/meetingMinutesApi.js'
import MinutesSyncController, { bindMinutesSync } from './MinutesSyncController.js'
import { replaceEditorDocument } from './replaceDocument.js'

// 목업 모드에서는 다른 참여자가 없으므로 확인 요청을 보내지 않는다.
export const minutesSyncEnabled = import.meta.env.VITE_USE_MOCK !== 'true'

// 다른 참여자가 저장한 문서를 확인해 편집기에 반영한다. 반영하지 못하고 알려야 할 서버 version을 돌려준다(없으면 null).
// enabled는 배포 전 편집 가능한 문서인지, paused는 지금 확인을 쉬어야 하는지(isSyncPaused)다.
export default function useMinutesSync({ meetingId, editor, autosave, enabled, paused, onApplied, onPublished }) {
  const [notice, setNotice] = useState(null)
  const syncRef = useRef(null)
  const handlers = useRef({ onApplied, onPublished })
  const active = Boolean(editor && enabled && minutesSyncEnabled)

  useEffect(() => {
    handlers.current = { onApplied, onPublished }
  }, [onApplied, onPublished])

  useEffect(() => {
    if (!active) return undefined
    const controller = new MinutesSyncController({
      meetingId,
      autosave,
      load: (options) => getMeetingMinutes(meetingId, options),
      replace: (content, base) => replaceEditorDocument(editor, content, base),
      onNotice: setNotice,
      onApplied: (latest) => handlers.current.onApplied?.(latest),
      onPublished: (latest) => handlers.current.onPublished?.(latest),
    })
    syncRef.current = controller
    const unbind = bindMinutesSync({ controller })
    return () => {
      unbind()
      if (syncRef.current === controller) syncRef.current = null
    }
  }, [active, editor, autosave, meetingId])

  // 컨트롤러는 멈춘 채로 만들어지므로, 새로 만든 뒤에도 지금 멈춤 상태를 넘긴다.
  useEffect(() => {
    syncRef.current?.setPaused(paused)
  }, [active, editor, autosave, meetingId, paused])

  return active ? notice : null
}

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useBlocker } from 'react-router'
import { getMeetingMinutes } from '../../../api/meetingMinutesApi.js'
import { saveMinutesEditHistory, saveMinutesContent } from '../../../api/minutesApi.js'
import MinutesAutosaveController from './MinutesAutosaveController.js'

// enabled는 서버 기준으로 편집할 수 있는 문서인지다. 이 화면에서 배포를 확인하면(state.published) 이동 차단과 창 이벤트도 거둔다.
export default function useMinutesAutosave({ meetingId, minutes, viewer, enabled, onSaved }) {
  const [controller] = useState(() => new MinutesAutosaveController({
    content: minutes.content, version: minutes.version, updatedAt: minutes.updatedAt, enabled,
    save: (payload) => saveMinutesContent(meetingId, payload),
    saveEditHistory: () => saveMinutesEditHistory(meetingId),
    loadLatest: () => getMeetingMinutes(meetingId),
    pendingHistory: Boolean(enabled && viewer?.participantId != null && minutes.lastEditor?.participantId === viewer.participantId),
    onSaved: (metadata, content) => onSaved({ ...minutes, content, ...metadata }),
  }))
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  const editable = enabled && !state.published
  const blocker = useBlocker(editable && state.dirty)

  useEffect(() => {
    controller.setOnSaved((metadata, content) => onSaved({ ...minutes, content, ...metadata }))
  }, [controller, minutes, onSaved])

  useEffect(() => {
    controller.start()
    return () => controller.stop()
  }, [controller])

  useEffect(() => {
    if (blocker.state === 'blocked' && !state.dirty) blocker.proceed()
    else if (blocker.state === 'blocked') controller.flush()
  }, [blocker, controller, state.dirty])

  useEffect(() => {
    if (!editable) return
    const flush = () => controller.finishEditing()
    const onVisibility = () => { if (document.hidden) flush() }
    window.addEventListener('blur', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('blur', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [controller, editable])

  useEffect(() => {
    if (!editable || !state.dirty) return
    const beforeUnload = (event) => {
      controller.flush()
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [controller, editable, state.dirty])

  return { controller, state, blocker }
}

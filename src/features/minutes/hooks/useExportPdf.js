import { useEffect, useRef, useState } from 'react'
import { exportMeetingMinutesPdf } from '../api/meetingMinutesApi.js'
import { canExportMeetingRowPdf, exportErrorMessage, fallbackPdfFilename, isCancelledExport, saveBlob } from '../services/exportPdf.js'

// 서버 PDF를 받아 저장한다. 실패하면 화면에 보일 문구를, 성공하면 null을 돌려준다.
// meeting에는 meetingId와, 응답 헤더에 파일 이름이 없을 때 쓸 title·startAt이 있어야 한다.
// signal이 중단되면 파일을 저장하지 않고 취소 오류를 그대로 던진다(오류 문구로 바꾸지 않는다).
export async function downloadMinutesPdf(meeting, { signal } = {}) {
  try {
    const { blob, filename } = await exportMeetingMinutesPdf(meeting.meetingId, { signal })
    // 응답이 취소와 같은 때에 도착해도 저장하지 않는다.
    signal?.throwIfAborted()
    saveBlob(blob, filename || fallbackPdfFilename(meeting))
    return null
  } catch (caught) {
    if (isCancelledExport(caught) || signal?.aborted) throw caught
    return exportErrorMessage(caught)
  }
}

// 열람 화면의 「PDF로 내보내기」와 회의 목록 행이 같은 내려받기 처리를 쓴다. enabled가 false면 눌러도 요청하지 않는다.
// 화면이 사라지거나 회의가 바뀌면 진행 중인 요청을 중단하고, 그 결과로는 저장도 상태 갱신도 하지 않는다.
export function useExportPdf(meeting, enabled) {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState(null)
  const inFlight = useRef(false)
  const controllerRef = useRef(null)
  const meetingId = meeting?.meetingId

  useEffect(() => () => {
    controllerRef.current?.abort()
    controllerRef.current = null
    inFlight.current = false
    setDownloading(false)
    setError(null)
  }, [meetingId])

  const exportPdf = async () => {
    // 상태 갱신 전에 연속 클릭이 들어와도 한 번만 요청한다.
    if (inFlight.current || !enabled) return
    inFlight.current = true
    const controller = new AbortController()
    controllerRef.current = controller
    setDownloading(true)
    setError(null)
    try {
      const message = await downloadMinutesPdf(meeting, { signal: controller.signal })
      if (!controller.signal.aborted) setError(message)
    } catch (caught) {
      if (!isCancelledExport(caught) && !controller.signal.aborted) throw caught
    } finally {
      if (!controller.signal.aborted) {
        inFlight.current = false
        controllerRef.current = null
        setDownloading(false)
      }
    }
  }

  return { enabled, downloading, error, exportPdf }
}

// 회의 목록 행용. row는 목록 응답의 행 그대로다.
export function useMeetingRowExportPdf(row) {
  return useExportPdf(row, canExportMeetingRowPdf(row))
}

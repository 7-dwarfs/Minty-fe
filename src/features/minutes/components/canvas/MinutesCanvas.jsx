import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EditorContent, useEditor } from '@tiptap/react'
import { Selection } from '@tiptap/pm/state'
import Button from '@/shared/components/Button'
import Card from '@/shared/components/Card'
import ConfirmDialog from '@/shared/components/ConfirmDialog'
import Icon from '@/shared/components/Icon'
import { getMeetingMinutes } from '../../api/meetingMinutesApi.js'
import { publishMinutes } from '../../api/minutesApi.js'
import pageStyles from '../../pages/MeetingMinutesPage.module.css'
import useMinutesAutosave from './useMinutesAutosave.js'
import { isEditConflict, isPublished } from './MinutesAutosaveController.js'
import { publishInOrder } from './minutesOperations.js'
import { exceededLimits, limitMessages, measureDocument } from './documentLimits.js'
import { createCanvasExtensions } from './canvasExtensions.js'
import CanvasBubbleMenu from './CanvasBubbleMenu.jsx'
import TableRowMenu from './TableRowMenu.jsx'
import { cleanPastedSlice } from './pasteCleanup.js'
import useCanvasPanels from './useCanvasPanels.js'
import CommentsPanel from './comments/CommentsPanel.jsx'
import HistoryPanel from './history/HistoryPanel.jsx'
import RevisionPreview from './history/RevisionPreview.jsx'
import PresenceBar from './presence/PresenceBar.jsx'
import usePresence from './presence/usePresence.js'
import { isSyncPaused } from './MinutesSyncController.js'
import useMinutesSync from './useMinutesSync.js'
import styles from './MinutesCanvas.module.css'

function errorMessage(error) {
  if (error?.code === 'MINUTES_NOT_READY') return '회의록을 생성 중입니다. 잠시 후 다시 시도해 주세요.'
  if (error?.status === 403 || error?.code === 'MEETING_ACCESS_DENIED') return '회의록을 수정할 권한이 없습니다.'
  if (error?.status === 404) return '회의 또는 회의록을 찾을 수 없습니다.'
  if (error?.code === 'MINUTES_CONTENT_TOO_LARGE') return limitMessages.size
  if (error?.code === 'INVALID_MINUTES_CONTENT') return '회의록 문서 형식이나 크기를 확인해 주세요.'
  return '회의록을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.'
}

function publishErrorMessage(error) {
  if (isEditConflict(error)) return '다른 참여자가 방금 회의록을 고쳤어요. 바뀐 내용을 확인한 뒤 다시 배포해 주세요.'
  if (error?.code === 'MEETING_ACCESS_DENIED' || error?.status === 403) return '회의록을 배포할 권한이 없습니다'
  if (error?.code === 'MINUTES_SAVE_REQUIRED') return '저장하지 못한 수정이 있어 배포하지 않았어요. 저장 상태를 확인해 주세요.'
  return '회의록을 배포하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.'
}

const staleMessages = {
  publish: '그 사이 다른 참여자가 수정해 최신 내용을 불러왔어요. 바뀐 내용을 확인한 뒤 배포해 주세요.',
  restore: '그 사이 다른 참여자가 수정해 최신 내용을 불러왔어요. 되돌리려면 히스토리에서 버전을 다시 골라 주세요.',
}

// 숫자 뒤에 붙는 조사. 받침 있는 읽기(일·삼·육·칠·팔·영)로 끝나면 "을"이다.
const objectParticle = (number) => ('136780'.includes(String(number).slice(-1)) ? '을' : '를')

function noticeText({ published, panel, shown }) {
  if (panel === 'history') {
    if (published) return '배포된 회의록의 변경 내역이에요. 히스토리는 볼 수만 있고, 되돌리기를 포함한 모든 변경이 잠겨 있어요.'
    if (shown) return `버전 ${shown.versionNo}${shown.current ? '(현재)를' : objectParticle(shown.versionNo)} 보고 있어요. 배포 전에는 이전 버전으로 되돌릴 수 있어요.`
    return '배포 전에는 이전 버전으로 되돌릴 수 있어요.'
  }
  if (published) {
    return panel === 'comments'
      ? '배포된 회의록이에요. 배포 전에 남긴 하이라이트와 의견은 볼 수만 있고, 새로 추가하거나 수정할 수 없어요.'
      : '배포된 회의록이에요. 내용 수정, 하이라이트, 의견 작성이 모두 잠겨 있어요.'
  }
  return panel === 'comments'
    ? '배포 전이에요. 중요한 내용에 하이라이트하고 의견을 남겨 함께 검토한 뒤 배포하세요.'
    : '배포 전에는 내용을 눌러 바로 수정할 수 있어요. 배포하면 회의록이 확정되어 더 이상 수정할 수 없어요.'
}

export default function MinutesCanvas({ meetingId, minutes, viewer, onSaved, onLatest, initialSelection = null, notice = null }) {
  const { controller, state, blocker } = useMinutesAutosave({ meetingId, minutes, viewer, enabled: minutes.status === 'COMPLETED' && !minutes.publishedAt, onSaved })
  // 배포 요청이 성공했거나, 쓰기 요청이 409 MINUTES_PUBLISHED를 받았거나, 5초 확인이 배포된 문서를 받으면 저장 컨트롤러가 배포를 기록한다(state.published).
  // 그때부터 배포된 문서를 다시 읽기 전이나 그 읽기가 실패한 뒤에도 배포된 문서로 다룬다.
  const published = Boolean(minutes.publishedAt) || state.published
  const canEdit = minutes.status === 'COMPLETED' && !published
  const [panel, setPanel] = useState(null)
  const [selectedAnchor, setSelectedAnchor] = useState(null)
  const [threadFocus, setThreadFocus] = useState(null)
  const [limitNotice, setLimitNotice] = useState(null)
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState(null)
  const [staleNotice, setStaleNotice] = useState(notice?.kind ? staleMessages[notice.kind] : null)
  const [conflictStep, setConflictStep] = useState('notice')
  if (!state.conflict && conflictStep !== 'notice') setConflictStep('notice')
  const [remoteConfirm, setRemoteConfirm] = useState(false)
  const [toolbar] = useState(() => document.querySelector('[data-minutes-toolbar]'))
  useEffect(() => {
    if (!toolbar) console.warn('[data-minutes-toolbar]를 찾지 못해 히스토리·배포 버튼을 그리지 않습니다.')
  }, [toolbar])
  const reloadStale = useCallback((latest, kind) => onLatest(latest, null, { kind }), [onLatest])
  const allowedCommentIds = useRef(new Set())
  const [extensions] = useState(() => createCanvasExtensions({ onSelectComment: (anchorId) => {
    setSelectedAnchor(anchorId)
    setThreadFocus({ anchorId })
    setPanel('comments')
  }, onLimit: (kind) => {
    setLimitNotice({ message: limitMessages[kind] })
  } }))
  useEffect(() => {
    if (!limitNotice) return undefined
    const timer = setTimeout(() => setLimitNotice(null), 6000)
    return () => clearTimeout(timer)
  }, [limitNotice])
  const [initialContent] = useState(() => minutes.content)
  const editor = useEditor({
    extensions, content: initialContent, immediatelyRender: false, editable: canEdit && !state.resolving,
    editorProps: {
      attributes: { class: styles.document, 'aria-label': '회의록 문서', role: 'textbox', 'aria-multiline': 'true', 'aria-readonly': String(!canEdit), spellcheck: 'true' },
      transformPasted: (slice) => cleanPastedSlice(slice, allowedCommentIds.current),
    },
    onCreate: ({ editor: current }) => {
      // 서버가 받은 문서도 편집기가 서식이 같은 인접 글을 한 노드로 합치면 제한을 넘을 수 있다. 열 때 알려 주고, 줄이는 편집만 허용한다.
      const over = exceededLimits(measureDocument(current.state.doc))
      if (over.length > 0) setLimitNotice({ message: `이 문서는 편집기에서 열면 제한을 넘습니다. ${over.map((key) => limitMessages[key]).join(' ')} 넘은 부분을 줄이기 전에는 그 항목을 늘리는 편집이 막힙니다.` })
      if (initialSelection == null) return
      current.commands.command(({ tr }) => {
        tr.setSelection(Selection.near(tr.doc.resolve(Math.min(initialSelection.position, tr.doc.content.size))))
        return true
      })
      if (initialSelection.focused) current.commands.focus()
    },
    onUpdate: ({ editor: current }) => controller.change(current.getJSON()),
    onBlur: () => controller.finishEditing(),
  })
  const panels = useCanvasPanels({ meetingId, version: state.version, editor, controller, canEdit, selectedAnchor, setSelectedAnchor, setPanel,
    allowedCommentIdsRef: allowedCommentIds, onStale: reloadStale })
  const { preview, closePreview, refreshComments, openHistory, hideCommentMarks } = panels
  const editingEnabled = canEdit && !state.resolving && !state.locked && !preview && !panels.busy && !publishing

  const peers = usePresence({ meetingId, editor, enabled: canEdit && !state.conflict && !state.resolving && !preview, version: state.version, dirty: state.dirty })

  useEffect(() => {
    editor?.setEditable(editingEnabled, false)
  }, [editor, editingEnabled])

  useEffect(() => {
    if (panel === 'comments') refreshComments()
  }, [panel, refreshComments])

  useEffect(() => {
    if (panel !== 'comments') hideCommentMarks()
  }, [panel, hideCommentMarks])

  useEffect(() => {
    if (!panel) return undefined
    const close = (event) => {
      const selector = panel === 'history'
        ? '[data-history-panel], [data-open-history], dialog'
        : '[data-comments-panel], [data-open-comment], [data-bubble-menu], dialog'
      if (!event.target.closest?.(selector)) setPanel(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [panel])

  useEffect(() => {
    if (panel !== 'history' && preview) closePreview()
  }, [panel, preview, closePreview])

  const showLatest = useCallback(() => controller.resolve(() => getMeetingMinutes(meetingId), onLatest), [controller, meetingId, onLatest])

  // 다른 참여자가 저장한 문서를 5초마다 확인한다. 저장하지 않은 수정이 없으면 바로 반영하고 의견을 다시 읽는다.
  // 배포됐으면 확인 컨트롤러가 저장 컨트롤러에 배포를 기록한 뒤, 받은 응답으로 캔버스를 다시 만든다(다시 읽지 않는다). 저장하지 않은 수정은 버린다.
  const remoteVersion = useMinutesSync({
    meetingId, editor, autosave: controller, enabled: canEdit, onApplied: refreshComments, onPublished: onLatest,
    paused: isSyncPaused({ publishing, preview: Boolean(preview), conflict: state.conflict, locked: state.locked, resolving: state.resolving, busy: panels.busy }),
  })
  // 내 수정이 남아 반영하지 못한 새 버전이 있을 때만 알린다. 저장이 충돌하면 충돌 안내가, 저장이 받아들여져 최신이 되면 알림이 사라진다.
  const remoteChanged = remoteVersion != null && remoteVersion > state.version && !state.conflict
  if (!remoteChanged && remoteConfirm) setRemoteConfirm(false)
  async function showRemoteLatest() {
    // 보내는 중인 저장이 있으면 그 결과를 본 뒤에 바꾼다. 충돌이면 충돌 안내가 이어 받고, 받아들여져 최신이 됐으면 바꾸지 않는다.
    if (controller.inFlight) await controller.pendingCommit
    if (!controller.conflict && remoteVersion > controller.version) showLatest()
  }

  // 저장 컨트롤러가 배포를 기록한 뒤 다시 읽은 배포된 문서로 캔버스를 다시 만든다.
  useEffect(() => {
    controller.setOnPublished(onLatest)
    return () => controller.setOnPublished(null)
  }, [controller, onLatest])

  // 순서는 publishInOrder가 정한다. 배포가 확인되면 다시 읽기가 실패해도 문서는 읽기 전용으로 남고, 알림 줄의 다시 시도로 다시 읽는다.
  async function publish() {
    setPublishing(true)
    setPublishError(null)
    const result = await publishInOrder({
      controller, publish: (baseVersion) => publishMinutes(meetingId, baseVersion), loadLatest: () => getMeetingMinutes(meetingId),
    })
    if (result.status === 'stale') {
      reloadStale(result.latest, 'publish')
      return
    }
    if (result.status === 'failed') setPublishError(publishErrorMessage(result.error))
    setPublishing(false)
  }

  function toggleHistory() {
    if (panel === 'history') {
      closePreview()
      setPanel(null)
    } else {
      setPanel('history')
      openHistory()
    }
  }

  const shown = panels.history.items.find((item) => item.kind === 'VERSION' && item.revisionNo === preview?.revisionNo)
  const canPublishNow = canEdit && Boolean(viewer?.canPublish) && !state.conflict && !state.resolving && !panels.busy && !publishing && !(preview && !shown?.current)
  const hasError = state.error && !isEditConflict(state.error) && !isPublished(state.error)

  return (
    <div className={`${styles.layout} ${panel ? styles.withPanel : ''}`}>
      {toolbar && createPortal(<>
        {/* 공통 Button에는 선택(Selected) 상태와 aria-pressed가 없어 히스토리 토글만 기능 전용 버튼으로 둔다(카탈로그 6절 "히스토리 버튼 Selected"). */}
        <button type="button" className={`${styles.toolbarButton} ${panel === 'history' ? styles.toolbarButtonPressed : ''}`} aria-pressed={panel === 'history'}
          data-open-history onClick={toggleHistory}><Icon name="history" size={16} />히스토리</button>
        {published
          ? <Button icon="check" disabled>배포 완료</Button>
          : <Button icon="send" disabled={!canPublishNow} onClick={publish}>배포</Button>}
      </>, toolbar)}
      <section className={styles.cardColumn} aria-labelledby="minutes-title">
        <Card>
          <div className={styles.cardHead}>
            <div className={styles.cardTitleRow}>
              <h2 id="minutes-title">AI 구조화 회의록</h2>
              <PresenceBar editor={editor} peers={peers} version={state.version} />
              <span className={pageStyles.templateName}>표준 회의록 템플릿</span>
            </div>
            <p className={styles.notice}>
              <Icon name={published && !panel ? 'lock' : 'info'} size={16} />
              {noticeText({ published, panel, shown })}
            </p>
          </div>
          {staleNotice && <div role="status" className={styles.alertRow}>
            <p>{staleNotice}</p>
            <Button variant="secondary" size="sm" onClick={() => setStaleNotice(null)}>닫기</Button>
          </div>}
          {state.conflict && conflictStep === 'closed' && <div role="alert" className={styles.alertRow}>
            <p>다른 참여자가 먼저 저장했어요. 편집한 내용은 이 화면에 남아 있어요.</p>
            <Button variant="secondary" size="sm" onClick={() => setConflictStep('confirm')}>최신 내용 보기</Button>
          </div>}
          {remoteChanged && <div role="status" className={styles.alertRow}>
            <p>다른 참여자가 수정했어요. 편집한 내용은 이 화면에 남아 있어요.</p>
            <Button variant="secondary" size="sm" onClick={() => setRemoteConfirm(true)}>최신 내용 보기</Button>
          </div>}
          {hasError &&<div role="alert" className={styles.alertRow}>
            <p>{errorMessage(state.error)}</p>
            {state.error?.status !== 403 && <Button variant="secondary" size="sm" onClick={() => controller.retry()}>다시 시도</Button>}
          </div>}
          {publishError && <p role="alert" className={styles.alertRow}>{publishError}</p>}
          {/* 배포가 기록된 뒤 배포된 문서를 읽지 못하면 읽기 전용인 채로 둔다. 다시 시도는 저장을 다시 보내지 않고 문서만 다시 읽는다. */}
          {state.publishedLoadFailed && <div role="alert" className={styles.alertRow}>
            <p>회의록이 배포되었지만 최신 내용을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p>
            <Button variant="secondary" size="sm" onClick={() => controller.loadPublished()}>다시 시도</Button>
          </div>}
          {limitNotice && <p role="alert" className={styles.alertRow}>{limitNotice.message}</p>}
          {panels.error && !state.conflict && <p role="alert" className={styles.alertRow}>{panels.error}</p>}
          {/* 의견 목록을 한 번도 받지 못하면 의견 패널을 열 길이 없으므로 다시 시도를 패널 밖에 둔다. */}
          {panels.commentsError && !panels.commentsLoaded && <div role="alert" className={styles.alertRow}>
            <p>의견을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p>
            <Button variant="secondary" size="sm" onClick={panels.refreshComments}>다시 시도</Button>
          </div>}
          {preview && <RevisionPreview revision={preview} />}
          <div className={styles.currentDocument} hidden={Boolean(preview)}><EditorContent editor={editor} className={styles.documentFrame} /></div>
          {editor && editingEnabled && <CanvasBubbleMenu editor={editor} onRequestComment={panels.commentsLoaded ? panels.requestComment : undefined} />}
          {editor && editingEnabled && <TableRowMenu editor={editor} />}
          {minutes.lastEditor && <p className={pageStyles.editInfo}>수정됨 ({minutes.lastEditor.name})</p>}
        </Card>
      </section>
      {panel === 'comments' && <CommentsPanel comments={panels.comments} loading={!panels.commentsLoaded && !panels.commentsError} error={panels.commentsError}
        commentCount={panels.commentCount} highlightCount={panels.highlightCount} readOnly={published} canEdit={canEdit && !preview} busy={panels.busy || state.resolving || publishing}
        selectedAnchor={selectedAnchor} threadFocus={threadFocus} draft={panels.draft} composerBody={panels.composerBody} composerFocus={panels.composerFocus}
        onComposerBody={panels.setComposerBody} onSubmit={panels.submitDraft} onCancelDraft={panels.cancelDraft} onReply={panels.replyComment}
        onDelete={panels.deleteComment} onQuote={panels.quote} onRetry={panels.refreshComments} onClose={() => setPanel(null)} />}
      {panel === 'history' && <HistoryPanel items={panels.history.items} hasMore={panels.history.hasMore} loading={panels.history.loading}
        published={published} canRestore={canEdit} shownRevisionNo={preview?.revisionNo} busy={panels.busy || state.resolving || publishing}
        onShow={panels.showRevision} onRestore={panels.restore} onMore={panels.moreHistory} onClose={() => setPanel(null)} />}
      <ConfirmDialog open={state.conflict && conflictStep === 'notice'} tone="primary" title="다른 참여자가 먼저 저장했어요"
        description="편집하던 내용은 이 화면에 그대로 남아 있어요. 필요하면 내용을 복사해 둔 뒤 최신 내용을 확인해 주세요."
        confirmLabel="최신 내용 보기" cancelLabel="닫기" onConfirm={() => setConflictStep('confirm')} onClose={() => setConflictStep('closed')} />
      {/* 공통 ConfirmDialog에는 진행 중(busy) 상태가 없다. 다시 누른 확인은 controller.resolve가 무시하고, 최신 내용을 읽는 동안의 취소는 여기서 무시한다.
          저장 충돌 뒤와 "다른 참여자가 수정했어요" 알림 뒤에 같은 확인을 거친다. */}
      <ConfirmDialog open={(state.conflict && conflictStep === 'confirm') || remoteConfirm} title="최신 내용을 볼까요?"
        description="지금 편집한 내용은 사라지고, 다른 참여자가 저장한 최신 내용으로 바뀌어요."
        confirmLabel="최신 내용 보기" cancelLabel="취소" onConfirm={state.conflict ? showLatest : showRemoteLatest}
        onClose={() => {
          if (state.resolving) return
          if (state.conflict) setConflictStep('closed')
          else setRemoteConfirm(false)
        }} />
      <ConfirmDialog open={blocker.state === 'blocked' && Boolean(state.error || state.conflict)} title="저장하지 않고 나가시겠습니까?"
        description="이동하면 저장하지 않은 변경 내용이 사라질 수 있어요."
        confirmLabel="저장하지 않고 나가기" cancelLabel="계속 작성" onConfirm={() => blocker.proceed()} onClose={() => blocker.reset()} />
    </div>
  )
}

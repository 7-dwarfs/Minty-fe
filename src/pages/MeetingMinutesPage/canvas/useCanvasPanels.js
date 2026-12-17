import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEditorState } from '@tiptap/react'
import { EditorState } from '@tiptap/pm/state'
import { getMeetingMinutes } from '../../../api/meetingMinutesApi.js'
import { isEditConflict } from './MinutesAutosaveController.js'
import { exclusiveWrite, runPanelOperation } from './minutesOperations.js'
import { createMinutesComment, deleteMinutesComment, getMinutesComments, getMinutesRevision, getMinutesRevisions, replyMinutesComment, restoreMinutesRevision } from '../../../api/minutesApi.js'
import relocateSelection from './relocateSelection.js'
import panelErrorMessage from './panelErrorMessage.js'
import { countHighlights } from './highlightCount.js'
import { commentPluginKey, commentPositions, removeUnknownCommentMarks, setCommentDisplay, stripUnknownCommentJson } from './comments/commentPlugin.js'

const HISTORY_PAGE_SIZE = 30

const threadSize = (comment) => 1 + (comment.replies ?? []).filter((reply) => !reply.deleted).length

export default function useCanvasPanels({ meetingId, version, editor, controller, canEdit, selectedAnchor, setSelectedAnchor, setPanel, allowedCommentIdsRef, onStale = null }) {
  const [comments, setComments] = useState([])
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [commentsError, setCommentsError] = useState(null)
  const [history, setHistory] = useState({ items: [], hasMore: false, loaded: false, loading: false })
  const [draft, setDraft] = useState(null)
  const [composerBody, setComposerBody] = useState('')
  const [composerFocus, setComposerFocus] = useState(0)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const mounted = useRef(false)
  const operationPending = useRef(false)
  const commentsRequest = useRef(0)
  const historyRequest = useRef(0)
  const doc = useEditorState({ editor, selector: ({ editor: current }) => current?.state.doc ?? null })
  const positions = useMemo(() => doc ? commentPositions(doc) : new Map(), [doc])
  const highlightCount = useMemo(() => countHighlights(doc), [doc])
  const visibleComments = useMemo(() => comments.filter((item) => !item.deleted && positions.has(item.anchorId))
    .sort((left, right) => positions.get(left.anchorId).from - positions.get(right.anchorId).from), [comments, positions])
  const commentCount = useMemo(() => visibleComments.reduce((sum, item) => sum + threadSize(item), 0), [visibleComments])

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const refreshComments = useCallback(async () => {
    const request = ++commentsRequest.current
    setCommentsError(null)
    try {
      const list = await getMinutesComments(meetingId)
      if (!mounted.current || request !== commentsRequest.current) return
      setComments(list)
      setCommentsLoaded(true)
      setCommentsError(null)
    } catch (cause) {
      if (mounted.current && request === commentsRequest.current) setCommentsError(panelErrorMessage(cause))
    }
  }, [meetingId])

  const loadHistory = useCallback(async (before) => {
    const request = ++historyRequest.current
    setHistory((previous) => ({ ...previous, loading: true }))
    try {
      const result = await getMinutesRevisions(meetingId, { ...(before ? { before } : {}), size: HISTORY_PAGE_SIZE })
      if (!mounted.current || request !== historyRequest.current) return null
      setHistory((previous) => ({ items: before ? [...previous.items, ...result.items] : result.items, hasMore: result.hasMore, loaded: true, loading: false }))
      return result
    } catch (cause) {
      if (mounted.current && request === historyRequest.current) {
        setError(panelErrorMessage(cause))
        setHistory((previous) => ({ ...previous, loading: false }))
      }
      return null
    }
  }, [meetingId])

  const moreHistory = () => {
    if (history.loading || !history.hasMore) return
    const last = history.items.findLast((item) => item.kind === 'VERSION')
    if (last) loadHistory(last.revisionNo)
  }

  useEffect(() => {
    let live = true
    getMinutesComments(meetingId).then((list) => {
      if (!live) return
      setComments(list)
      setCommentsLoaded(true)
    }, (cause) => { if (live) setCommentsError(panelErrorMessage(cause)) })
    return () => { live = false }
  }, [meetingId])

  useEffect(() => {
    allowedCommentIdsRef.current = new Set(comments.filter((item) => !item.deleted).map((item) => item.anchorId))
    const counts = new Map(visibleComments.map((item) => [item.anchorId, threadSize(item)]))
    setCommentDisplay(editor, { counts, selectedId: selectedAnchor })
  }, [comments, visibleComments, editor, selectedAnchor, allowedCommentIdsRef])

  const hasStale = useRef(false)
  useEffect(() => {
    hasStale.current = commentsLoaded && comments.some((item) => !item.deleted && !positions.has(item.anchorId))
  }, [commentsLoaded, comments, positions])
  useEffect(() => {
    if (hasStale.current) refreshComments()
  }, [version, refreshComments])

  useEffect(() => {
    controller.setPaused(Boolean(preview))
    return () => controller.setPaused(false)
  }, [controller, preview])

  useEffect(() => {
    controller.setRecovery(async (content) => {
      const list = await getMinutesComments(meetingId)
      if (!mounted.current || !editor || editor.isDestroyed) return null
      const allowed = new Set(list.filter((item) => !item.deleted).map((item) => item.anchorId))
      const recovered = stripUnknownCommentJson(content, allowed)
      if (!recovered) return null
      setComments(list)
      setCommentsLoaded(true)
      allowedCommentIdsRef.current = allowed
      removeUnknownCommentMarks(editor, allowed)
      return editor.schema.nodeFromJSON(recovered).toJSON()
    })
    return () => controller.setRecovery(null)
  }, [controller, editor, meetingId, allowedCommentIdsRef])

  const hideCommentMarks = useCallback(() => {
    setSelectedAnchor(null)
    setCommentDisplay(editor, { draftVisible: false })
  }, [editor, setSelectedAnchor])

  function cancelDraft() {
    setDraft(null)
    setCommentDisplay(editor, { draft: null })
  }

  function requestComment({ from, to, quotedText }) {
    if (!canEdit || busy || preview || controller.conflict || controller.resolving) return
    setDraft({ anchorId: crypto.randomUUID(), quotedText })
    setCommentDisplay(editor, { draft: { from, to }, draftVisible: true })
    setPanel('comments')
    setComposerFocus((value) => value + 1)
    setError(null)
  }

  const run = (operation) => runPanelOperation(operation, {
    controller, pending: operationPending, isMounted: () => mounted.current, setBusy, setError, refreshComments, loadHistory,
  })

  function applyDocument(content, metadata) {
    const nextState = EditorState.create({ schema: editor.schema, doc: editor.schema.nodeFromJSON(content), plugins: editor.state.plugins })
    editor.view.updateState(nextState)
    controller.acceptExternal(metadata, editor.getJSON())
  }

  const createOnce = (body, anchorId, fixedRange) => exclusiveWrite(controller, async (baseVersion) => {
    const range = fixedRange ?? commentPluginKey.getState(editor.state).draft
    if (!range || !editor.state.doc.textBetween(range.from, range.to).trim()) throw { code: 'MINUTES_SELECTION_LOST' }
    const mark = editor.schema.marks.comment.create({ commentId: anchorId })
    const content = editor.state.tr.addMark(range.from, range.to, mark).doc.toJSON()
    let response
    try {
      response = await createMinutesComment(meetingId, { baseVersion, content, anchorId, body })
    } catch (cause) {
      if (isEditConflict(cause)) return null
      throw cause
    }
    if (!mounted.current || editor.isDestroyed) return true
    editor.view.dispatch(editor.state.tr.addMark(range.from, range.to, mark).setMeta('addToHistory', false))
    controller.acceptExternal(response, editor.getJSON())
    setComments((previous) => [...previous.filter((item) => item.commentId !== response.comment.commentId), response.comment])
    setSelectedAnchor(anchorId)
    setComposerBody('')
    cancelDraft()
    return true
  })

  async function recoverFromConflict(body) {
    const original = commentPluginKey.getState(editor.state).draft
    const oldDoc = editor.state.doc
    const latest = await getMeetingMinutes(meetingId)
    if (!mounted.current || editor.isDestroyed || latest.minutes?.version == null || !latest.minutes.content) throw { code: 'MINUTES_DOCUMENT_CHANGED' }
    applyDocument(latest.minutes.content, { version: latest.minutes.version, lastEditor: latest.minutes.lastEditor, updatedAt: latest.minutes.updatedAt })
    setCommentDisplay(editor, { selectedId: null, draft: null })
    refreshComments()
    const relocated = relocateSelection(oldDoc, original, editor.state.doc)
    if (relocated) {
      setCommentDisplay(editor, { draft: relocated, draftVisible: true })
      if (await createOnce(body, draft.anchorId, relocated)) return true
    }
    setCommentDisplay(editor, { draft: null })
    setDraft((previous) => previous && { ...previous, needsReselect: true })
    throw { code: 'MINUTES_DOCUMENT_CHANGED' }
  }

  const submitDraft = () => run(async () => {
    const body = composerBody.trim()
    if (!draft || !editor || !body) return
    if (draft.needsReselect) throw { code: 'MINUTES_DOCUMENT_CHANGED' }
    try {
      if (!await createOnce(body, draft.anchorId)) await recoverFromConflict(body)
    } catch (cause) {
      setCommentDisplay(editor, { draftVisible: false })
      throw cause
    }
  })

  const replyComment = (commentId, body) => run(async () => {
    if (!canEdit || preview) return
    await replyMinutesComment(meetingId, commentId, body)
    await refreshComments()
  })

  const deleteComment = (comment) => run(async () => {
    if (!canEdit || preview) return
    if (!comments.some((item) => item.commentId === comment.commentId)) {
      await deleteMinutesComment(meetingId, comment.commentId)
      await refreshComments()
      return
    }
    await exclusiveWrite(controller, async () => {
      await deleteMinutesComment(meetingId, comment.commentId)
      const latest = await getMeetingMinutes(meetingId)
      if (!mounted.current || editor.isDestroyed || latest.minutes?.version == null) return
      applyDocument(latest.minutes.content, { version: latest.minutes.version, lastEditor: latest.minutes.lastEditor, updatedAt: latest.minutes.updatedAt })
    })
    setSelectedAnchor(null)
    await refreshComments()
  })

  const showRevision = (revisionNo) => run(async () => {
    const revision = await getMinutesRevision(meetingId, revisionNo)
    if (mounted.current) setPreview(revision)
  })

  const openHistory = () => run(async () => {
    const load = async () => {
      const result = await loadHistory()
      const current = result?.items.find((item) => item.kind === 'VERSION')
      if (current) {
        const revision = await getMinutesRevision(meetingId, current.revisionNo)
        if (mounted.current) setPreview(revision)
      }
    }
    if (canEdit && !controller.conflict && !controller.error) await controller.exclusive(async () => { await controller.historyPending(); await load() })
    else await load()
  })

  const closePreview = useCallback(() => { setPreview(null); controller.setPaused(false) }, [controller])

  const restore = (revisionNo) => {
    if (!canEdit || !preview) return undefined
    return run(async () => {
      const stale = await exclusiveWrite(controller, async (baseVersion) => {
        let response
        try {
          response = await restoreMinutesRevision(meetingId, revisionNo, baseVersion)
        } catch (cause) {
          if (!isEditConflict(cause) || !onStale) throw cause
          return getMeetingMinutes(meetingId)
        }
        if (!mounted.current || editor.isDestroyed) return null
        applyDocument(response.content, response)
        setSelectedAnchor(null)
        setPreview(null)
        return null
      })
      if (stale) {
        onStale(stale, 'restore')
        return
      }
      await refreshComments()
      const result = await loadHistory()
      const current = result?.items.find((item) => item.kind === 'VERSION')
      if (current && mounted.current) setPreview(await getMinutesRevision(meetingId, current.revisionNo))
    })
  }

  function quote(anchorId) {
    const range = positions.get(anchorId)
    if (!range) return
    if (preview) closePreview()
    setSelectedAnchor(anchorId)
    editor.chain().focus().setTextSelection(range).scrollIntoView().run()
  }

  return { comments: visibleComments, commentsLoaded, commentsError, commentCount, highlightCount, refreshComments, history, loadHistory, moreHistory,
    draft, composerBody, setComposerBody, composerFocus, cancelDraft, requestComment, submitDraft, replyComment, deleteComment,
    preview, showRevision, openHistory, closePreview, hideCommentMarks, restore, busy, error, positions, quote }
}

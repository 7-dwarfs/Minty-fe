import { useContext, useEffect, useRef } from 'react'
import Avatar from '@/shared/components/Avatar'
import Button from '@/shared/components/Button'
import CountBadge from '@/shared/components/CountBadge'
import Icon from '@/shared/components/Icon'
import IconButton from '@/shared/components/IconButton'
import Textarea from '@/shared/components/Textarea'
import { formatShortDateTime } from '../../../services/formatMinutesView.js'
import styles from '../MinutesCanvas.module.css'
import { DraftContext, replyKey } from './commentDrafts.js'

const COMMENT_MAX_LENGTH = 2000

function ReplyForm({ commentId, busy, onReply }) {
  const { drafts, setDraft, clearDraft } = useContext(DraftContext)
  const key = replyKey(commentId)
  const body = drafts[key] ?? ''
  return <form className={styles.replyForm} onSubmit={async (event) => {
    event.preventDefault()
    if (!body.trim() || busy) return
    if (await onReply(commentId, body.trim())) clearDraft(key)
  }}>
    <Textarea size="sm" aria-label="답글" value={body} maxLength={COMMENT_MAX_LENGTH} autoFocus disabled={busy}
      onChange={(event) => setDraft(key, event.target.value)} />
    <div className={styles.formActions}>
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => clearDraft(key)}>취소</Button>
      <Button type="submit" size="sm" disabled={busy || !body.trim()}>답글 등록</Button>
    </div>
  </form>
}

function Entry({ comment, canDelete, busy, onDelete }) {
  const name = comment.author?.name ?? '참여자'
  return <div className={styles.entry}>
    {/* 이름은 바로 옆 글자로 읽히므로 아바타는 화면 읽기 프로그램에서 숨긴다. */}
    <span className={styles.entryAvatar} aria-hidden="true"><Avatar name={name} size={32} /></span>
    <div className={styles.entryBody}>
      <div className={styles.entryMeta}>
        <strong>{name}</strong>
        <time dateTime={comment.createdAt}>{formatShortDateTime(comment.createdAt)}</time>
        {canDelete && comment.mine && <span className={styles.entryAction}>
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => onDelete(comment)}>삭제</Button>
        </span>}
      </div>
      <p>{comment.content}</p>
    </div>
  </div>
}

function Thread({ comment, selected, focusRequest, canEdit, busy, onReply, onDelete, onQuote }) {
  const ref = useRef(null)
  const { drafts, setDraft } = useContext(DraftContext)
  useEffect(() => {
    if (!focusRequest) return
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    ref.current?.focus({ preventScroll: true })
  }, [focusRequest])
  const replying = replyKey(comment.commentId) in drafts
  return <article ref={ref} data-thread tabIndex={0} aria-label={`${comment.author?.name ?? '참여자'}님의 의견`}
    className={`${styles.thread} ${selected ? styles.threadSelected : ''}`}>
    {/* 인용문은 한 줄 말줄임으로 문서 위치를 여는 글이라 공통 Button(가운데 정렬·고정 높이) 대신 기능 전용 버튼으로 둔다. */}
    <button type="button" className={styles.quote} disabled={busy} onClick={() => onQuote(comment.anchorId)} aria-label="의견 원문으로 이동">
      {comment.quotedText || '원문 없음'}
    </button>
    <Entry comment={comment} canDelete={canEdit} busy={busy} onDelete={onDelete} />
    {(comment.replies ?? []).filter((reply) => !reply.deleted).map((reply) => <Entry key={reply.commentId} comment={reply} canDelete={canEdit} busy={busy} onDelete={onDelete} />)}
    {canEdit && (replying ? <ReplyForm commentId={comment.commentId} busy={busy} onReply={onReply} />
      : <div className={styles.threadActions}>
        <Button variant="ghost" size="sm" icon="reply" disabled={busy} onClick={() => setDraft(replyKey(comment.commentId), '')}>답글 달기</Button>
      </div>)}
  </article>
}

export default function CommentsPanel(props) {
  const { comments, loading, error, commentCount, highlightCount, readOnly, canEdit, busy, selectedAnchor, threadFocus, draft, composerBody, composerFocus,
    onComposerBody, onSubmit, onCancelDraft, onReply, onDelete, onQuote, onRetry, onClose } = props
  const composer = useRef(null)
  useEffect(() => { if (composerFocus > 0) composer.current?.focus() }, [composerFocus])
  return <section className={styles.sidePanel} aria-label="의견" data-comments-panel onKeyDown={(event) => {
    if (!event.target.matches('[data-thread]') || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const items = [...event.currentTarget.querySelectorAll('[data-thread]')]
    const index = items.indexOf(event.target)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))
    event.preventDefault()
    items[next]?.focus()
  }}>
    <header className={styles.panelHeader}>
      <h3><Icon name="forum" size={20} />의견<CountBadge count={commentCount} tone="neutral" /></h3>
      <div className={styles.panelHeaderSide}>
        <span className={styles.panelSide}>{readOnly ? '읽기 전용' : `하이라이트 ${highlightCount}`}</span>
        <IconButton icon="close" label="의견 패널 닫기" size="md" variant="muted" onClick={onClose} />
      </div>
    </header>
    <div className={styles.panelScroll}>
      {error && <div role="alert" className={styles.panelError}>
        <p className={styles.panelNote}>{error}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>다시 시도</Button>
      </div>}
      {loading && <p role="status" className={styles.panelNote}>의견을 불러오는 중이에요</p>}
      {comments.map((comment) => <Thread key={comment.commentId} comment={comment} selected={selectedAnchor === comment.anchorId}
        focusRequest={threadFocus?.anchorId === comment.anchorId ? threadFocus : null} canEdit={canEdit} busy={busy}
        onReply={onReply} onDelete={onDelete} onQuote={onQuote} />)}
    </div>
    {canEdit ? <form className={styles.composer} onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
      {draft && <div className={styles.composerQuote}>
        <p>{draft.needsReselect ? '문서가 바뀌었어요. 글을 다시 골라 주세요.' : draft.quotedText.slice(0, 120)}</p>
        <Button variant="ghost" size="sm" onClick={onCancelDraft}>취소</Button>
      </div>}
      <Textarea ref={composer} size="sm" aria-label="의견" maxLength={COMMENT_MAX_LENGTH} value={composerBody} disabled={busy}
        placeholder="선택한 내용에 의견을 남겨 주세요" onChange={(event) => onComposerBody(event.target.value)} />
      <div className={styles.formActions}>
        <Button type="submit" size="sm" icon="send" disabled={busy || !draft || draft.needsReselect || !composerBody.trim()}>의견 등록</Button>
      </div>
    </form> : <div className={styles.composerLocked}><Icon name="lock" size={16} />배포된 회의록에는 의견을 남길 수 없어요</div>}
  </section>
}

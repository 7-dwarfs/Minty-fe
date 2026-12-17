import Button from '@/shared/components/Button'
import Icon from '@/shared/components/Icon'
import IconButton from '@/shared/components/IconButton'
import { formatShortDateTime } from '../../../services/formatMinutesView.js'
import styles from '../MinutesCanvas.module.css'

function describe(item) {
  if (item.kind === 'PUBLISH') return `버전 ${item.versionNo}를 배포했어요. 이후 수정·하이라이트·의견이 모두 잠겼어요.`
  if (item.kind === 'COMMENT') return item.quotedText ? `「${item.quotedText}」에 의견을 남겼어요.` : '삭제된 의견이에요.'
  if (item.kind === 'REPLY') return item.quotedText ? `「${item.quotedText}」 의견에 답글을 남겼어요.` : '삭제된 의견의 답글이에요.'
  if (item.changeType === 'AI_GENERATED') return '표준 회의록 템플릿으로 회의록을 자동 생성했어요.'
  if (item.changeType === 'RESTORE') return `이전 버전으로 되돌렸어요.${item.summary ? ` ${item.summary}` : ''}`
  return item.summary ?? '문서 내용 수정'
}

function icon(item) {
  if (item.kind === 'PUBLISH') return 'verified'
  if (item.kind === 'COMMENT') return 'chat_bubble'
  if (item.kind === 'REPLY') return 'reply'
  if (item.changeType === 'RESTORE') return 'restore'
  return item.changeType === 'AI_GENERATED' ? 'auto_awesome' : 'edit'
}

export default function HistoryPanel({ items, hasMore, loading, published, canRestore, shownRevisionNo, busy, onShow, onRestore, onMore, onClose }) {
  return <section className={styles.sidePanel} aria-label="변경 히스토리" data-history-panel>
    <header className={styles.panelHeader}>
      <div>
        <h3><Icon name="history" size={20} />변경 히스토리</h3>
        <p className={styles.panelDescription}>{published ? '배포 이후에는 모든 변경이 잠겨 더 이상 기록되지 않아요.' : '배포 전까지의 변경 내역이 기록돼요.'}</p>
      </div>
      <div className={styles.panelHeaderSide}>
        <IconButton icon="close" label="히스토리 패널 닫기" size="md" variant="muted" onClick={onClose} />
      </div>
    </header>
    <div className={styles.panelScroll} onScroll={(event) => {
      const target = event.currentTarget
      if (hasMore && !loading && target.scrollHeight - target.scrollTop - target.clientHeight < 80) onMore()
    }}>
      <ol className={styles.timeline} aria-label="변경 히스토리 목록">
        {items.map((item) => {
          const version = item.kind === 'VERSION'
          const key = `${item.kind}-${item.revisionNo ?? item.commentId ?? 'publish'}`
          return <li key={key} className={styles.timelineItem}>
            <span className={`${styles.timelineIcon} ${version && item.current ? styles.timelineCurrent : ''} ${item.changeType === 'AI_GENERATED' ? styles.timelineAi : ''}`}>
              <Icon name={icon(item)} size={16} />
            </span>
            <div className={styles.timelineBody}>
              <div className={styles.timelineMeta}>
                {item.kind === 'PUBLISH' && <span className={styles.publishPill}>배포</span>}
                {version && <span className={`${styles.versionPill} ${item.current ? styles.versionCurrent : ''}`}>
                  {`버전 ${item.versionNo}`}{item.current ? (published ? ' · 배포본' : ' · 현재') : ''}
                </span>}
                <strong>{item.actor?.name ?? (item.changeType === 'AI_GENERATED' ? 'AI' : '참여자')}</strong>
                <time dateTime={item.at}>{formatShortDateTime(item.at)}</time>
              </div>
              <p>{describe(item)}</p>
              {version && (item.revisionNo !== shownRevisionNo || (canRestore && !item.current)) && <div className={styles.timelineActions}>
                {item.revisionNo !== shownRevisionNo && <Button variant="ghost" size="sm" disabled={busy} onClick={() => onShow(item.revisionNo)}>이 버전 보기</Button>}
                {canRestore && !item.current && <Button variant="secondary" size="sm" disabled={busy} onClick={() => onRestore(item.revisionNo)}>이 버전으로 되돌리기</Button>}
              </div>}
            </div>
          </li>
        })}
      </ol>
      {loading && <p role="status" className={styles.panelNote}>히스토리를 불러오는 중이에요</p>}
    </div>
  </section>
}

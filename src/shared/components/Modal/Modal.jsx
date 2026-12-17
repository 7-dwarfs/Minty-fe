import { useEffect, useId, useRef } from 'react'
import IconButton from '../IconButton'
import styles from './Modal.module.css'

// 브라우저 기본 <dialog>를 쓴다. 뒤 막(Overlay/Dim), Esc로 닫기, 포커스 가두기를 브라우저가 처리한다.
// size: 'form'(최대 576, 프로필 입력) · 'edit'(1040, 회의 일정 수정) · 'confirm'(640, 정보 상자가 있는 확인)
//       · 'alert'(440, 글자만 있는 확인). confirm·alert는 ConfirmDialog가 쓴다.
// fullScreenOnMobile: 긴 모달(회의 수정)은 모바일에서 전체 화면 + 본문 스크롤
// size 'meetingConfirm': Figma 취소 확인(640, 여백 24). busy: 대화상자 처리 중 접근성 상태.
export default function Modal({
  open,
  onClose,
  title,
  size = 'form',
  footer,
  hideClose = false,
  labelledBy,
  fullScreenOnMobile = false,
  busy = false,
  children,
}) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!busy || !open) return undefined
    const dialog = ref.current
    // 요청 중에는 native dialog의 기본 Esc 닫기도 차단한다.
    const preventCancel = (event) => event.preventDefault()
    const preventEscape = (event) => {
      if (event.key === 'Escape') event.preventDefault()
    }
    dialog.addEventListener('cancel', preventCancel)
    // 비활성 버튼에서 포커스가 body로 이동해도 Esc를 차단한다.
    document.addEventListener('keydown', preventEscape, true)
    return () => {
      dialog.removeEventListener('cancel', preventCancel)
      document.removeEventListener('keydown', preventEscape, true)
    }
  }, [busy, open])

  function handleCancel(event) {
    // Esc를 눌렀을 때 브라우저가 바로 닫지 않게 막고, 열림 상태를 가진 쪽(onClose)이 닫게 한다
    event.preventDefault()
    onClose?.()
  }

  const className = [styles.dialog, styles[size], fullScreenOnMobile && styles.fullScreenOnMobile]
    .filter(Boolean)
    .join(' ')

  return (
    <dialog ref={ref} className={className} aria-labelledby={title ? titleId : labelledBy} aria-busy={busy || undefined} onCancel={handleCancel}>
      {open && (
        <>
          {title && (
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          )}
          {!hideClose && (
            <span className={styles.close}>
              <IconButton icon="close" label="닫기" size="md" iconSize={24} variant="muted" onClick={onClose} />
            </span>
          )}
          <div className={styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </>
      )}
    </dialog>
  )
}

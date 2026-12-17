import { useId } from 'react'
import Button from '../Button'
import Modal from '../Modal'
import styles from './ConfirmDialog.module.css'

// 되돌릴 수 없는 동작 확인(DESIGN.md modal-confirm, dialog-confirm). window.confirm 대신 쓴다.
// 정보 상자(children)가 있으면 640(회의 취소·종료), 없으면 440(회의실 입장 확인)이다.
// tone: 'danger'(레드, 회의 취소·삭제) · 'primary'(민트, 회의 종료·입장)
// variant: 'meeting'은 Figma 회의 취소 확인의 여백·글자, busy는 요청 중 버튼 잠금·닫기 차단이다.
// 확인 모달의 정보·상태는 장식 아이콘 없이 글자만 쓴다. 정보 상자 안의 레이블·값 줄은 쓰는 쪽이 만든다(정보 줄은 이번 목록에 없다).
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = '확인',
  cancelLabel = '닫기',
  tone = 'danger',
  variant = 'default',
  busy = false,
}) {
  const titleId = useId()
  const meetingVariant = variant === 'meeting'
  function close() {
    if (!busy) onClose?.()
  }
  return (
    <Modal
      open={open}
      onClose={close}
      size={children ? (meetingVariant ? 'meetingConfirm' : 'confirm') : 'alert'}
      busy={busy}
      hideClose
      labelledBy={titleId}
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={close}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} size="lg" disabled={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={[styles.text, meetingVariant && styles.meetingText].filter(Boolean).join(' ')}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {children && <div className={[styles.info, meetingVariant && styles.meetingInfo].filter(Boolean).join(' ')}>{children}</div>}
    </Modal>
  )
}

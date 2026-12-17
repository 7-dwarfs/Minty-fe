import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/shared/components/Icon'
import TableFilterButton from '@/shared/components/TableFilterButton'
import { DEFAULT_SORT_LABEL, SORT_DIRECTIONS } from '../services/overview.js'
import styles from './SortMenu.module.css'

const OPTIONS = [{ value: null, label: DEFAULT_SORT_LABEL }, ...SORT_DIRECTIONS]

// 표 머리 한 열의 정렬 메뉴(기본 순서·오름차순·내림차순). 여는 버튼은 공통 TableFilterButton이고,
// 메뉴는 TableFilterButton의 안내대로 쓰는 쪽이 그린다. 표의 가로 스크롤·둥근 모서리에 잘리지 않도록 body에 띄운다.
// direction: 이 열의 현재 방향('asc' · 'desc') 또는 null(이 열로 정렬하지 않음). onChange(direction | null)
export default function SortMenu({ column, direction, onChange }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const anchorRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()
  const current = OPTIONS.find((option) => option.value === direction) ?? OPTIONS[0]

  const focusTrigger = () => anchorRef.current?.querySelector('button')?.focus()
  const close = (restoreFocus) => {
    setOpen(false)
    setPosition(null)
    if (restoreFocus) focusTrigger()
  }

  // 여는 버튼 아래에 두고, 화면 오른쪽을 넘으면 버튼 오른쪽 끝에 맞춘다.
  useLayoutEffect(() => {
    if (!open) return
    const anchor = anchorRef.current.getBoundingClientRect()
    const menuWidth = menuRef.current?.offsetWidth ?? 0
    const left = Math.min(anchor.left, window.innerWidth - menuWidth - 8)
    setPosition({ top: anchor.bottom + 4, left: Math.max(left, 8) })
  }, [open])

  // 자리를 잡아 메뉴가 보이면 선택된 항목에 초점을 둔다(숨긴 동안에는 초점을 받을 수 없다).
  useEffect(() => {
    if (open && position) menuRef.current?.querySelector('[aria-checked="true"]')?.focus()
  }, [open, position])

  // 열려 있는 동안: 바깥을 누르거나 스크롤·창 크기가 바뀌면 닫는다.
  useEffect(() => {
    if (!open) return undefined
    const dismiss = () => {
      setOpen(false)
      setPosition(null)
    }
    // 같은 머리 칸(열 이름)을 누른 것은 바깥이 아니다. 그 클릭이 여는 버튼으로 넘어와 메뉴를 닫는다.
    const owner = anchorRef.current?.closest('[role="columnheader"]') ?? anchorRef.current
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target) && !owner?.contains(event.target)) dismiss()
    }
    const onViewportChange = dismiss
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open])

  const onMenuKeyDown = (event) => {
    const items = [...menuRef.current.querySelectorAll('[role="menuitemradio"]')]
    const index = items.indexOf(document.activeElement)
    const move = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key]
    if (move !== undefined) {
      event.preventDefault()
      items[(move + items.length) % items.length].focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  const choose = (value) => {
    close(true)
    if (value !== direction) onChange(value)
  }

  return (
    <span className={styles.anchor} ref={anchorRef}>
      {direction && (
        <span className={styles.direction}>
          <Icon name={direction === 'asc' ? 'arrow_upward' : 'arrow_downward'} size={16} />
        </span>
      )}
      <TableFilterButton
        open={open}
        label={`${column} 정렬, 현재 ${current.label}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      />
      {open && createPortal(
        <ul
          id={menuId}
          ref={menuRef}
          className={styles.menu}
          role="menu"
          aria-label={`${column} 정렬`}
          style={position ? { top: position.top, left: position.left } : { visibility: 'hidden' }}
          onKeyDown={onMenuKeyDown}
        >
          {OPTIONS.map((option) => (
            <li key={option.label} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={option.value === direction}
                tabIndex={-1}
                className={styles.item}
                onClick={() => choose(option.value)}
              >
                <span className={styles.check}>
                  {option.value === direction && <Icon name="check" size={16} />}
                </span>
                {option.label}
              </button>
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </span>
  )
}

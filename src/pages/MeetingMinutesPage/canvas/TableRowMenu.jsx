import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import Icon from '@/shared/components/Icon'
import { addTableRowBelow, currentTableRow, deleteTableRow, moveTableRow } from './tableRows.js'
import styles from './MinutesCanvas.module.css'

// 표의 본문 행에 커서가 있으면 그 행을 더하고 지우고 옮기는 도구 막대를 보인다. 글을 고른 동안에는 선택 도구 막대에 자리를 내준다.
// 선택 도구 막대와 같은 어두운 막대라 같은 기능 전용 버튼 모양을 쓴다(CanvasBubbleMenu.jsx).
export default function TableRowMenu({ editor }) {
  const row = useEditorState({ editor, selector: ({ editor: current }) => currentTableRow(current.state) })
  return (
    <BubbleMenu editor={editor} pluginKey="minutesTableRowMenu" options={{ placement: 'top', offset: 8, shift: { padding: 8 } }}
      shouldShow={({ editor: current, element, view, state, from, to }) => current.isEditable && from === to
        && Boolean(currentTableRow(state)) && (view.hasFocus() || element.contains(document.activeElement))}
      className={styles.bubbleMenu} data-bubble-menu aria-label="표 행 도구" onMouseDown={(event) => event.preventDefault()}>
      <button type="button" className={styles.bubbleButton} disabled={!row?.canAdd} onClick={() => addTableRowBelow(editor)}>
        <Icon name="add" size={16} />아래에 행 추가</button>
      <button type="button" className={styles.bubbleButton} disabled={!row?.canMoveUp} aria-label="행을 위로 옮기기" onClick={() => moveTableRow(editor, -1)}>
        <Icon name="arrow_upward" size={16} /></button>
      <button type="button" className={styles.bubbleButton} disabled={!row?.canMoveDown} aria-label="행을 아래로 옮기기" onClick={() => moveTableRow(editor, 1)}>
        <Icon name="arrow_downward" size={16} /></button>
      <span className={styles.menuDivider} aria-hidden="true" />
      <button type="button" className={styles.bubbleButton} disabled={!row?.canDelete} onClick={() => deleteTableRow(editor)}>
        <Icon name="delete" size={16} />행 삭제</button>
    </BubbleMenu>
  )
}

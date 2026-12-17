import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import Icon from '@/shared/components/Icon'
import { highlightColors } from './canvasExtensions.js'
import styles from './MinutesCanvas.module.css'

const colorNames = { orange: '주황', blue: '파랑', teal: '청록' }

// 선택 도구 막대(DESIGN.md selection-toolbar)는 카탈로그 5절의 회의록 기능 전용 UI다. 어두운 바탕 위 글자 버튼과 하이라이트 색 점은
// 공통 Button·EventSwatch에 맞는 변형(어두운 바탕, orange·blue·teal)이 없어 이 막대 안에서만 쓰는 버튼으로 그린다.
export default function CanvasBubbleMenu({ editor, onRequestComment }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({ highlight: current.isActive('highlight'), color: current.getAttributes('highlight').color }),
  })

  return (
    <BubbleMenu editor={editor} options={{ placement: 'top', offset: 8, shift: { padding: 8 } }}
      shouldShow={({ editor: current, element, view, from, to }) => current.isEditable && from !== to
        && Boolean(current.state.doc.textBetween(from, to).trim()) && (view.hasFocus() || element.contains(document.activeElement))}
      className={styles.bubbleMenu} data-bubble-menu aria-label="선택한 글 도구" onMouseDown={(event) => event.preventDefault()}>
      <span className={styles.bubbleLabel}><Icon name="border_color" size={16} />하이라이트</span>
      <span className={styles.bubbleColors}>
        {highlightColors.map((color) => {
          const pressed = active.highlight && active.color === color
          return <button key={color} type="button" aria-label={`${colorNames[color]} 하이라이트${pressed ? ' 지우기' : ''}`}
            aria-pressed={pressed} className={styles.colorButton} data-color={color}
            onClick={() => (pressed ? editor.chain().focus().unsetHighlight().run() : editor.chain().focus().setHighlight({ color }).run())} />
        })}
      </span>
      {onRequestComment && <>
        <span className={styles.menuDivider} aria-hidden="true" />
        <button type="button" className={styles.bubbleButton} onClick={() => {
          const { from, to } = editor.state.selection
          onRequestComment({ editor, from, to, quotedText: editor.state.doc.textBetween(from, to, ' ') })
        }}><Icon name="add_comment" size={16} />의견 달기</button>
      </>}
    </BubbleMenu>
  )
}

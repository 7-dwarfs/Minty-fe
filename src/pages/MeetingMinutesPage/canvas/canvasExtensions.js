import { Mark, mergeAttributes } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import { OrderedList, TaskList, TaskItem } from '@tiptap/extension-list'
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table'
import { createCommentPlugin } from './comments/commentPlugin.js'
import DocumentGuard from './documentGuard.js'
import SummaryBox from './summaryBox.js'
import { addTableRowBelow } from './tableRows.js'
import Presence from './presence/presenceExtension.js'

export const highlightColors = ['orange', 'blue', 'teal']

export const Comment = Mark.create({
  name: 'comment',
  inclusive: false,
  excludes: '',
  addOptions() { return { onSelect: null } },
  addProseMirrorPlugins() { return [createCommentPlugin(this.options.onSelect)] },
  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-comment-id'),
        renderHTML: (attributes) => ({ 'data-comment-id': attributes.commentId }),
      },
    }
  },
  parseHTML() { return [{ tag: 'span[data-comment-id]' }] },
  renderHTML({ HTMLAttributes }) { return ['span', HTMLAttributes, 0] },
})

const CanvasHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: 'orange',
        parseHTML: (element) => element.getAttribute('data-color') || 'orange',
        renderHTML: (attributes) => ({ 'data-color': attributes.color }),
      },
    }
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-h': () => this.editor.commands.toggleHighlight({ color: 'orange' }) }
  },
})

// 기본 orderedList의 type 속성은 서버 허용 목록에 없어 start만 보낸다.
const CanvasOrderedList = OrderedList.extend({
  addAttributes() { return { start: this.parent().start } },
})

// Table 기본 단축키는 칸을 모두 고르고 지우면 표를 지우므로 쓰지 않는다.
// 본문 행의 마지막 칸에서 Tab을 누르면 같은 칸 구성의 행을 아래에 더한다(병합 칸이 있는 표는 더하지 않는다).
const CanvasTable = Table.extend({
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.goToNextCell() || addTableRowBelow(this.editor),
      'Shift-Tab': () => this.editor.commands.goToPreviousCell(),
    }
  },
})
// 서버 검사기가 colspan·rowspan·colwidth만 받으므로 기본 align 속성을 뺀다.
function withoutAlign() {
  const attributes = { ...this.parent() }
  delete attributes.align
  return attributes
}
const CanvasTableHeader = TableHeader.extend({ content: 'paragraph+', addAttributes: withoutAlign })
const CanvasTableCell = TableCell.extend({ content: 'paragraph+', addAttributes: withoutAlign })

// 페이지 제목(h1)과 카드 제목(h2) 아래에 오도록 문서 제목 1~3단계를 h3~h5로 그린다. JSON의 level은 1~3 그대로다.
// 편집기와 버전 미리보기가 같은 규칙을 쓴다.
const HEADING_LEVELS = [1, 2, 3]
const HEADING_TAG_OFFSET = 2
export function headingTag(level) {
  return `h${(HEADING_LEVELS.includes(level) ? level : HEADING_LEVELS[0]) + HEADING_TAG_OFFSET}`
}

// 그린 제목에는 data-level을 남겨 이 편집기 안에서 복사·붙여넣기해도 단계가 그대로다. 밖에서 붙여넣은 h1~h3은 같은 단계로 읽는다.
const headingExtension = (heading) => heading.extend({
  parseHTML() {
    return [
      ...this.options.levels.map((level) => ({ tag: `${headingTag(level)}[data-level="${level}"]`, attrs: { level } })),
      ...this.options.levels.map((level) => ({ tag: `h${level}`, attrs: { level } })),
    ]
  },
  renderHTML({ node, HTMLAttributes }) {
    const level = this.options.levels.includes(node.attrs.level) ? node.attrs.level : this.options.levels[0]
    return [headingTag(level), mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, { 'data-level': level }), 0]
  },
})
const CanvasStarterKit = StarterKit.extend({
  addExtensions() {
    return this.parent().map((extension) => (extension.name === 'heading' ? headingExtension(extension) : extension))
  },
})

export function createCanvasExtensions({ onSelectComment, onLimit } = {}) {
  return [
    // TrailingNode를 끈다. 켜 두면 열기만 해도 내용이 바뀌어 첫 방문자 이름으로 수정 기록이 생긴다.
    CanvasStarterKit.configure({ heading: { levels: HEADING_LEVELS }, link: false, code: false, codeBlock: false, orderedList: false, trailingNode: false }),
    CanvasOrderedList,
    CanvasHighlight.configure({ multicolor: true }),
    TaskList,
    TaskItem.configure({ nested: true, a11y: { checkboxLabel: (node) => `실행 과제 완료: ${node.textContent || '빈 과제'}` } }),
    CanvasTable.configure({ resizable: false }),
    TableRow,
    CanvasTableHeader,
    CanvasTableCell,
    Comment.configure({ onSelect: onSelectComment }),
    DocumentGuard.configure({ onLimit }),
    SummaryBox,
    Presence,
  ]
}

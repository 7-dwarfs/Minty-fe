import { useMemo } from 'react'
import Icon from '@/shared/components/Icon'
import { headingTag } from '../canvasExtensions.js'
import { buildRevisionDiff } from './revisionDiff.js'
import styles from '../MinutesCanvas.module.css'

const markClasses = { orange: styles.markOrange, blue: styles.markBlue, teal: styles.markTeal }

function FormattedText({ word }) {
  if (!word.runs) return word.value
  return word.runs.map((run, index) => {
    let node = run.value
    if (run.strike) node = <s>{node}</s>
    if (run.underline) node = <u>{node}</u>
    if (run.italic) node = <em>{node}</em>
    if (run.bold) node = <strong>{node}</strong>
    if (run.color && markClasses[run.color]) node = <mark className={markClasses[run.color]}>{node}</mark>
    return <span key={index}>{node}</span>
  })
}

function Words({ words, kind }) {
  return words.map((word, part) => word.added && kind === 'changed' ? <strong key={part}><span className={styles.srOnly}>추가된 글: </span><FormattedText word={word} /></strong>
    : word.removed ? <del key={part}><span className={styles.srOnly}>삭제된 글: </span><FormattedText word={word} /></del> : <span key={part}><FormattedText word={word} /></span>)
}

function TableRows({ rows, compared }) {
  return <table>
    <tbody>
      {rows.map((row, index) => {
        const kind = compared ? row.kind : 'same'
        const className = [kind === 'added' ? styles.diffAdded : '', kind === 'changed' ? styles.diffChanged : '', kind === 'removed' ? styles.diffRemoved : ''].join(' ')
        return <tr key={index} className={className}>
          {row.cells.map((cell, position) => {
            const Cell = cell.header ? 'th' : 'td'
            return <Cell key={position}>
              <Words words={cell.words} kind={kind} />
              {kind === 'added' && position === 0 && <span className={styles.addedBadge}><Icon name="add" size={12} />추가됨</span>}
            </Cell>
          })}
        </tr>
      })}
    </tbody>
  </table>
}

export default function RevisionPreview({ revision }) {
  const rows = useMemo(() => buildRevisionDiff(revision.content, revision.compareTo?.content), [revision])
  const compared = Boolean(revision.compareTo)
  const items = []
  rows.forEach((row, index) => {
    const isTableRow = (row.after ?? row.before).node.type === 'tableRow'
    const last = items.at(-1)
    if (isTableRow && last?.table) last.rows.push(row)
    else items.push(isTableRow ? { table: true, rows: [row], index } : { row, index })
  })
  return <div className={styles.diffDocument} aria-label={`버전 문서 미리보기(기록 ${revision.revisionNo}번)`} role="document">
    {items.map((item) => {
      if (item.table) return <TableRows key={item.index} rows={item.rows} compared={compared} />
      const { row, index } = item
      const block = row.after ?? row.before
      const type = block.node.type
      const Tag = type === 'heading' ? headingTag(block.node.attrs?.level) : 'div'
      const kind = compared ? row.kind : 'same'
      const summary = index === 1 && rows[0].after?.node.type === 'heading' && type === 'paragraph'
      const className = [styles.diffBlock, type === 'heading' ? styles.diffHeading : '', summary ? styles.diffSummary : '',
        kind === 'added' ? styles.diffAdded : '', kind === 'changed' ? styles.diffChanged : '', kind === 'removed' ? styles.diffRemoved : ''].join(' ')
      return <Tag key={index} className={className}>
        {['listItem', 'taskItem'].includes(type) && <span className={styles.blockKind}>{type === 'taskItem' ? block.node.attrs.checked ? '☑ ' : '☐ ' : block.ordinal != null ? `${block.ordinal}. ` : '• '}</span>}
        <Words words={row.words} kind={kind} />
        {block.text === '' && !row.words.some((word) => word.added || word.removed) && <span className={styles.srOnly}>빈 블록</span>}
        {kind === 'added' && <span className={styles.addedBadge}><Icon name="add" size={12} />추가됨</span>}
      </Tag>
    })}
  </div>
}

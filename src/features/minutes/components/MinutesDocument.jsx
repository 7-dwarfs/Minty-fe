import styles from '../pages/MeetingMinutesPage.module.css'

const highlightClasses = {
  orange: styles.highlightOrange,
  blue: styles.highlightBlue,
  teal: styles.highlightTeal,
}

// 모르는 노드는 조용히 빼지 않고 안내 문구로 남긴다.

function renderText(node, key) {
  let element = node.text
  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') element = <strong>{element}</strong>
    else if (mark.type === 'italic') element = <em>{element}</em>
    else if (mark.type === 'underline') element = <u>{element}</u>
    else if (mark.type === 'strike') element = <s>{element}</s>
    else if (mark.type === 'code') element = <code>{element}</code>
    else if (mark.type === 'highlight') {
      const colorClass = Object.hasOwn(highlightClasses, mark.attrs?.color) ? highlightClasses[mark.attrs.color] : ''
      element = <mark className={`${styles.highlight} ${colorClass}`}>{element}</mark>
    }
  }
  return <span key={key}>{element}</span>
}

function renderChildren(node) {
  return (node.content ?? []).map((child, index) => renderNode(child, index))
}

function renderNode(node, key) {
  switch (node.type) {
    case 'text': return renderText(node, key)
    case 'hardBreak': return <br key={key} />
    case 'paragraph': return <p key={key} className={styles.docParagraph}>{renderChildren(node)}</p>
    case 'heading': {
      // 페이지 제목(h1)과 카드 제목(h2) 아래이므로 문서 제목 1단계를 h3부터 그린다. 모양은 docHeading 하나로 같다.
      const Tag = `h${Math.min(Math.max(node.attrs?.level ?? 2, 1) + 2, 6)}`
      return <Tag key={key} className={styles.docHeading}>{renderChildren(node)}</Tag>
    }
    case 'bulletList': return <ul key={key} className={styles.docList}>{renderChildren(node)}</ul>
    case 'orderedList': return <ol key={key} className={styles.docList} start={node.attrs?.start ?? 1} type={node.attrs?.type}>{renderChildren(node)}</ol>
    case 'listItem': return <li key={key}>{renderChildren(node)}</li>
    case 'taskList': return <ul key={key} className={`${styles.docList} ${styles.docTaskList}`}>{renderChildren(node)}</ul>
    case 'taskItem': return (
      <li key={key}>
        <input type="checkbox" checked={Boolean(node.attrs?.checked)} disabled readOnly aria-label={node.attrs?.checked ? '완료' : '미완료'} />
        <div>{renderChildren(node)}</div>
      </li>
    )
    case 'blockquote': return <blockquote key={key} className={styles.docQuote}>{renderChildren(node)}</blockquote>
    case 'horizontalRule': return <hr key={key} className={styles.docRule} />
    case 'table': return (
      <div key={key} className={styles.docTableWrap} tabIndex={0} role="region" aria-label="회의록 표">
        <table className={styles.docTable}><tbody>{renderChildren(node)}</tbody></table>
      </div>
    )
    case 'tableRow': return <tr key={key}>{renderChildren(node)}</tr>
    // 머리 칸은 첫 행이 아닌 첫 열에도 올 수 있어 scope를 고정하지 않고 브라우저 추론에 맡긴다.
    case 'tableHeader': return <th key={key} colSpan={node.attrs?.colspan} rowSpan={node.attrs?.rowspan}>{renderChildren(node)}</th>
    case 'tableCell': return <td key={key} colSpan={node.attrs?.colspan} rowSpan={node.attrs?.rowspan}>{renderChildren(node)}</td>
    default: return <p key={key} className={styles.docUnsupported}>표시할 수 없는 내용이에요 ({node.type})</p>
  }
}

export default function MinutesDocument({ content }) {
  if (!content || content.type !== 'doc') return null
  return <div className={styles.doc}>{renderChildren(content)}</div>
}

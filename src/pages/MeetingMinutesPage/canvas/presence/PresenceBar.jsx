import { useEditorState } from '@tiptap/react'
import { countTextblocks, peerColor, summarizePeers, uniqueNames } from './presenceModel.js'
import { isExact } from './presencePlugin.js'
import styles from '../MinutesCanvas.module.css'

const VISIBLE_CHIPS = 3

export default function PresenceBar({ editor, peers, version }) {
  const { blockCount, exact } = useEditorState({
    editor,
    selector: ({ editor: current }) => (current
      ? { blockCount: countTextblocks(current.state.doc), exact: isExact(current.state) }
      : { blockCount: 0, exact: true }),
    equalityFn: (a, b) => a.blockCount === b.blockCount && a.exact === b.exact,
  })
  if (peers.length === 0) return null
  const chips = summarizePeers(peers, version, blockCount, exact)
  const shown = chips.slice(0, VISIBLE_CHIPS)
  const rest = chips.slice(VISIBLE_CHIPS)
  return (
    <div className={styles.presence}>
      <p className={styles.srOnly} role="status">{`${uniqueNames(peers).join(', ')} 님이 함께 편집 중입니다.`}</p>
      <ul className={styles.presenceList} aria-label="함께 편집 중인 참여자">
        {shown.map((chip) => (
          <li key={chip.name} className={styles.presenceChip} title={chip.description} tabIndex={0}>
            <span className={styles.presenceDot} style={{ background: peerColor(chip.participantId) }} aria-hidden="true" />
            <span className={styles.presenceName}>{chip.name}</span>
            <span className={styles.srOnly}>{`, ${chip.description.replaceAll('\n', ', ')}`}</span>
          </li>
        ))}
        {rest.length > 0 && (
          <li className={styles.presenceChip} title={rest.map((chip) => chip.description).join('\n')} tabIndex={0}>
            <span aria-hidden="true">{`+${rest.length}`}</span>
            <span className={styles.srOnly}>{`외 ${rest.length}명: ${rest.map((chip) => chip.description.replaceAll('\n', ', ')).join(', ')}`}</span>
          </li>
        )}
      </ul>
    </div>
  )
}

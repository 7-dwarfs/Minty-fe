import Icon from '../Icon'
import styles from './ToolbarButton.module.css'

// 화상회의 주최자 툴바 버튼(DESIGN.md toolbar-button). Hover·Pressed 모양은 없다.
// state: 'on'(음성·화면 켜짐) · 'off'(꺼짐) · 'recording'(녹음 켜짐). 녹음 꺼짐 모양은 정하지 않았다.
export default function ToolbarButton({ icon, state = 'on', onClick, children }) {
  return (
    <button
      type="button"
      className={[styles.button, styles[state]].join(' ')}
      aria-pressed={state !== 'off'}
      onClick={onClick}
    >
      <Icon name={icon} size={16} />
      <span>{children}</span>
    </button>
  )
}

import styles from './ChatMessage.module.css'

// 화상회의 채팅 메시지 한 개(DESIGN.md chat-panel의 Chat Message). 이름·시각과 회색 말 바탕이다.
// 채팅 패널, 입력·전송, 실시간 연결은 기능 폴더(src/features/meeting/)가 맡는다.
// time: 보이는 시각 글자, dateTime: <time>의 기계용 값(선택)
export default function ChatMessage({ name, time, dateTime, children }) {
  return (
    <article className={styles.root}>
      <header className={styles.meta}>
        <span className={styles.name}>{name}</span>
        <time className={styles.time} dateTime={dateTime}>
          {time}
        </time>
      </header>
      <p className={styles.bubble}>{children}</p>
    </article>
  )
}

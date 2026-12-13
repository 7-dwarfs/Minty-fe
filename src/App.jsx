import { Link } from 'react-router'
import { meetingMinutesPath } from './routes.js'
import styles from './App.module.css'

export default function App() {
  return (
    <main className={styles.container}>
      <h1>Minty</h1>
      <p>프로젝트를 시작할 준비가 되었습니다.</p>
      <h2>예시 회의 기록</h2>
      <ul className={styles.examples}>
        <li><Link to={meetingMinutesPath(1)}>주간 회의 · AI 회의록 완료</Link></li>
        <li><Link to={meetingMinutesPath(2)}>주간 회의 · 회의록 생성 중</Link></li>
        <li><Link to={meetingMinutesPath(3)}>주간 회의 · 회의록 생성 실패</Link></li>
        <li><Link to={meetingMinutesPath(4)}>주간 회의 · 요약 대기</Link></li>
        <li><Link to={meetingMinutesPath(5)}>주간 회의 · 예정</Link></li>
        <li><Link to={meetingMinutesPath(6)}>주간 회의 · 진행 중</Link></li>
        <li><Link to={meetingMinutesPath(7)}>주간 회의 · 배포 완료</Link></li>
        <li><Link to={meetingMinutesPath(404)}>존재하지 않는 회의</Link></li>
        <li><Link to={meetingMinutesPath(403)}>열람 권한이 없는 회의</Link></li>
      </ul>
    </main>
  )
}

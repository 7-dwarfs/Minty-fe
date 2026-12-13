import { Link } from 'react-router'
import styles from './App.module.css'

export default function App() {
  return (
    <main className={styles.container}>
      <h1>Minty</h1>
      <p>프로젝트를 시작할 준비가 되었습니다.</p>
      <h2>예시 회의 기록</h2>
      <ul className={styles.examples}>
        <li><Link to="/meetings/1/minutes">주간 회의 · AI 회의록 완료</Link></li>
        <li><Link to="/meetings/2/minutes">주간 회의 · 회의록 생성 중</Link></li>
        <li><Link to="/meetings/3/minutes">주간 회의 · 회의록 생성 실패</Link></li>
        <li><Link to="/meetings/4/minutes">주간 회의 · 요약 대기</Link></li>
        <li><Link to="/meetings/5/minutes">주간 회의 · 예정</Link></li>
        <li><Link to="/meetings/6/minutes">주간 회의 · 진행 중</Link></li>
        <li><Link to="/meetings/7/minutes">주간 회의 · 배포 완료</Link></li>
        <li><Link to="/meetings/404/minutes">존재하지 않는 회의</Link></li>
        <li><Link to="/meetings/403/minutes">열람 권한이 없는 회의</Link></li>
      </ul>
    </main>
  )
}

import { Link } from 'react-router'
import { meetingMinutesPath } from '../../../routes.js'
import styles from './MinutesExamples.module.css'

const examples = [
  [1, 'AI 회의록 완료'],
  [2, '회의록 생성 중'],
  [3, '회의록 생성 실패'],
  [4, '요약 대기'],
  [5, '예정'],
  [6, '진행 중'],
  [7, '배포 완료'],
  [8, '회의록 저장 충돌'],
  [9, '배포 완료, 내보내기 권한 없음'],
  [404, '존재하지 않는 회의'],
  [403, '열람 권한이 없는 회의'],
]

export default function MinutesExamples() {
  return (
    <section className={styles.container} aria-label="예시 회의 기록">
      <h2>예시 회의 기록</h2>
      <ul className={styles.examples}>
        {examples.map(([id, label]) => (
          <li key={id}><Link to={meetingMinutesPath(id)}>{label}</Link></li>
        ))}
      </ul>
    </section>
  )
}

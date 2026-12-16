import { Link, useLocation, useNavigate, useParams } from 'react-router'
import Button from '@/shared/components/Button'
import Card from '@/shared/components/Card'
import IconButton from '@/shared/components/IconButton'
import useMeetingMinutes from './useMeetingMinutes.js'
import MeetingInfo from './MeetingInfo.jsx'
import MinutesSection from './MinutesSection.jsx'
import MinutesStatusView from './MinutesStatusView.jsx'
import { getMinutesView } from './minutesStatus.js'
import { getMinutesErrorText } from './minutesErrorText.js'
import { meetingDetailPath } from '../../routes.js'
import styles from './MeetingMinutesPage.module.css'

export default function MeetingMinutesPage() {
  const { meetingId } = useParams()
  return <MeetingMinutesView key={meetingId} meetingId={meetingId} />
}

function MeetingMinutesView({ meetingId }) {
  const { minutesView, status, error, reload, replaceMinutesView, replaceMinutes } = useMeetingMinutes(meetingId)
  const navigate = useNavigate()
  const location = useLocation()
  // 목록에서 들어왔으면 이전 화면으로, 직접 열었으면 첫 화면으로 돌아간다.
  const goBack = () => (location.key === 'default' ? navigate('/') : navigate(-1))
  const view = minutesView ? getMinutesView(minutesView) : null
  const errorText = getMinutesErrorText(error)

  return (
    <div className={styles.page}>
      <header className={styles.titleRow}>
        <div className={styles.titleInner}>
          <span className={styles.backButton}>
            <IconButton icon="arrow_back" label="이전 화면으로 돌아가기" size="md" iconSize={24} onClick={goBack} />
          </span>
          {minutesView ? <MeetingInfo meeting={minutesView.meeting} minutes={minutesView.minutes} /> : (
            <div className={styles.titleText}><h1>회의 기록</h1></div>
          )}
          {/* TODO(#13): PDF로 내보내기 버튼을 이 영역에 추가 */}
          <div className={styles.toolbar} data-minutes-toolbar="">
            {minutesView?.meeting.status === 'ENDED' && ['pending', 'processing', 'failed'].includes(view) && (
              <Button icon="send" disabled>배포</Button>
            )}
            {(minutesView?.meeting.status === 'SCHEDULED' || minutesView?.meeting.status === 'IN_PROGRESS') && (
              <Link to={meetingDetailPath(meetingId)} className={`${styles.linkButton} ${styles.linkButtonSecondary}`}>회의 상세 보기</Link>
            )}
          </div>
        </div>
      </header>
      <div className={styles.content} aria-busy={status === 'loading'}>
        {status === 'loading' && (
          <section aria-label="회의 기록 불러오는 중">
            <Card>
              <MinutesStatusView spinner title="회의 기록을 불러오고 있어요" />
            </Card>
          </section>
        )}
        {status === 'error' && (
          <section aria-label="회의 기록 안내">
            <Card>
              <MinutesStatusView
                icon="error"
                iconClass={styles.iconRed}
                title={errorText.title}
                description={errorText.description}
                isError
              >
                {errorText.retryable && <Button variant="secondary" icon="refresh" onClick={reload}>다시 시도</Button>}
              </MinutesStatusView>
            </Card>
          </section>
        )}
        {status === 'success' && <MinutesSection meetingId={meetingId} minutesView={minutesView} view={view} onSaved={replaceMinutes} onLatest={replaceMinutesView} />}
      </div>
    </div>
  )
}

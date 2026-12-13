import { Link, useLocation, useNavigate, useParams } from 'react-router'
import useMeetingMinutes from './useMeetingMinutes.js'
import MeetingInfo from './MeetingInfo.jsx'
import MinutesSection from './MinutesSection.jsx'
import MinutesStatusView from './MinutesStatusView.jsx'
import Icon from './Icon.jsx'
import { getMinutesView } from './minutesStatus.js'
import { meetingDetailPath } from '../../routes.js'
import styles from './MeetingMinutesPage.module.css'

const errorTexts = {
  INVALID_INPUT: { title: '잘못된 요청이에요', description: '주소를 다시 확인해 주세요.' },
  UNAUTHORIZED: { title: '로그인이 필요해요', description: '다시 로그인한 뒤 이용해 주세요.' },
  MEETING_ACCESS_DENIED: { title: '이 회의의 기록을 볼 수 없어요', description: '열람 권한이 없는 회의예요.' },
  MEETING_NOT_FOUND: { title: '회의를 찾을 수 없어요', description: '삭제되었거나 없는 회의예요.' },
}
const retryableText = { title: '회의 기록을 불러오지 못했어요', description: '잠시 후 다시 시도해 주세요.' }

export default function MeetingMinutesPage() {
  const { meetingId } = useParams()
  const { minutesView, status, error, reload } = useMeetingMinutes(meetingId)
  const navigate = useNavigate()
  const location = useLocation()
  // 목록에서 들어왔으면 이전 화면으로, 직접 열었으면 첫 화면으로 돌아간다.
  const goBack = () => (location.key === 'default' ? navigate('/') : navigate(-1))
  const view = minutesView ? getMinutesView(minutesView) : null
  const errorText = errorTexts[error?.code]

  return (
    <div className={styles.page}>
      <header className={styles.titleRow}>
        <div className={styles.titleInner}>
          <button type="button" className={styles.backButton} onClick={goBack} aria-label="이전 화면으로 돌아가기">
            <Icon name="arrow_back" size={24} />
          </button>
          {minutesView ? <MeetingInfo meeting={minutesView.meeting} minutes={minutesView.minutes} /> : (
            <div className={styles.titleText}><h1>회의 기록</h1></div>
          )}
          {/* TODO(#20): 히스토리·배포 버튼, TODO(#13): PDF로 내보내기 버튼을 이 영역에 추가 */}
          <div className={styles.toolbar} data-minutes-toolbar="">
            {(minutesView?.meeting.status === 'SCHEDULED' || minutesView?.meeting.status === 'IN_PROGRESS') && (
              <Link to={meetingDetailPath(meetingId)} className={styles.stateButtonSecondary}>회의 상세 보기</Link>
            )}
          </div>
        </div>
      </header>
      <main className={styles.content} aria-busy={status === 'loading'}>
        {status === 'loading' && (
          <section className={styles.minutesCard} aria-label="회의 기록 불러오는 중">
            <MinutesStatusView spinner title="회의 기록을 불러오고 있어요" />
          </section>
        )}
        {status === 'error' && (
          <section className={styles.minutesCard} aria-label="회의 기록 안내">
            <MinutesStatusView
              icon="error"
              iconClass={styles.iconRed}
              title={(errorText ?? retryableText).title}
              description={(errorText ?? retryableText).description}
              isError
            >
              {!errorText && (
                <button type="button" className={styles.stateButtonSecondary} onClick={reload}>
                  <Icon name="refresh" size={18} />다시 시도
                </button>
              )}
            </MinutesStatusView>
          </section>
        )}
        {status === 'success' && <MinutesSection minutesView={minutesView} view={view} />}
      </main>
    </div>
  )
}

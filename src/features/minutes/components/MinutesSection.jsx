import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import Button from '@/shared/components/Button'
import Card from '@/shared/components/Card'
import Icon from '@/shared/components/Icon'
import MinutesCanvas from './canvas/MinutesCanvas.jsx'
import CommentDraftsProvider from './canvas/comments/CommentDraftsProvider.jsx'
import MinutesStatusView from './MinutesStatusView.jsx'
import { daysUntil, formatFailedAt, formatStartNotice } from '../services/formatMinutesView.js'
import { meetingRoomPath } from '../../../routes.js'
import styles from '../pages/MeetingMinutesPage.module.css'

function StateContent({ view, minutesView }) {
  const { meeting, minutes } = minutesView
  switch (view) {
    case 'scheduled': {
      const days = daysUntil(meeting.startAt)
      return (
        <MinutesStatusView
          icon="event_upcoming"
          iconClass={styles.iconMuted}
          title="아직 회의가 시작되지 않았어요"
          description={`회의는 ${formatStartNotice(meeting.startAt)}에 시작해요. 회의가 끝나면 AI가 회의록을 작성해 이곳에 보여드려요.`}
          badge={days > 0 ? `시작까지 ${days}일 남음` : days === 0 ? '오늘 시작해요' : null}
        />
      )
    }
    case 'inProgress':
      return (
        <MinutesStatusView
          icon="radio_button_checked"
          iconClass={styles.iconOrange}
          title="회의가 진행 중이에요"
          description="회의록은 회의가 끝난 뒤 AI가 요약해서 작성돼요. 지금 회의에 참여하려면 회의실에 입장하세요."
        >
          {/* 공통 Button은 링크로 그릴 수 없어(<button>만 지원) 같은 모양의 링크로 둔다. */}
          <Link to={meetingRoomPath(meeting.meetingId)} className={`${styles.linkButton} ${styles.linkButtonLive}`}>
            <Icon name="login" size={16} /><span className={styles.linkButtonLabel}>회의실 입장</span>
          </Link>
        </MinutesStatusView>
      )
    case 'pending':
      return (
        <MinutesStatusView
          icon="hourglass_top"
          iconClass={styles.iconMuted}
          title="AI 요약을 기다리고 있어요"
          description="회의가 끝나 요약 대기열에 등록됐어요. 차례가 되면 자동으로 요약이 시작돼요."
        />
      )
    case 'processing':
      return <MinutesStatusView logo spinner />
    case 'failed': {
      const failedAt = formatFailedAt(minutes.failedAt || minutes.updatedAt)
      return (
        <MinutesStatusView
          icon="error"
          iconClass={styles.iconRed}
          title="AI 요약에 실패했어요"
          description="요약 또는 저장 과정에서 문제가 발생했어요. 발언 기록은 안전하게 보관되어 있으니 다시 요약을 요청해 주세요."
          badge={failedAt ? `실패 시각 ${failedAt}` : null}
          isError
        >
          {/* 재요약 API가 생기기 전까지 비활성으로 두고 요청을 보내지 않는다. */}
          <Button icon="refresh" disabled>다시 요약하기</Button>
        </MinutesStatusView>
      )
    }
    default:
      return <MinutesStatusView icon="edit_note" iconClass={styles.iconMuted} title="아직 생성된 회의록이 없어요" />
  }
}

export default function MinutesSection({ meetingId, minutesView, view, onSaved, onLatest }) {
  const { minutes, viewer } = minutesView
  const [canvasState, setCanvasState] = useState({ generation: 0, selection: null, notice: null })
  const acceptLatest = useCallback((latest, selection = null, notice = null) => {
    onLatest(latest)
    setCanvasState((current) => ({ generation: current.generation + 1, selection, notice }))
  }, [onLatest])
  if (view === 'completed') {
    return (
      <CommentDraftsProvider>
        <MinutesCanvas key={canvasState.generation} meetingId={meetingId} minutes={minutes} viewer={viewer} onSaved={onSaved}
          initialSelection={canvasState.selection} notice={canvasState.notice} onLatest={acceptLatest} />
      </CommentDraftsProvider>
    )
  }
  return (
    <>
      <section aria-labelledby="minutes-title">
        <Card>
          <div className={styles.minutesHeader}>
            <h2 id="minutes-title">AI 구조화 회의록</h2>
            <span className={styles.templateName}>표준 회의록 템플릿</span>
          </div>
          <StateContent view={view} minutesView={minutesView} />
        </Card>
      </section>
      {/* 안내 문구는 요약 내용과 헷갈리지 않게 요약 상자 밖에 일반 글자로 둔다. */}
      {view === 'processing' && <p className={styles.processingNotice} role="status">AI가 요약하고 있어요</p>}
    </>
  )
}

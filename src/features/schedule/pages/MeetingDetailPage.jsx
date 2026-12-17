import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import AttendeeChip from '@/shared/components/AttendeeChip';
import Button from '@/shared/components/Button';
import Card from '@/shared/components/Card';
import { EventDot } from '@/shared/components/CalendarEvent';
import EmptyState from '@/shared/components/EmptyState';
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge';
import InvitationStatusBadge from '@/shared/components/InvitationStatusBadge';
import PageHeader from '@/shared/components/PageHeader';
import { getMeetingDetail } from '../api/meetingApi.js';
import { getReservationHost } from '../api/reservationApi.js';
import MeetingCancelModal from '../components/MeetingCancelModal.jsx';
import { canCancelMeeting } from '../utils/meetingCancel.js';
import MeetingEditModal from '../components/MeetingEditModal.jsx';
import InvitationResponseDialog from '../components/InvitationResponseDialog.jsx';
import { formatPreviewDateTime } from '../utils/reservation.js';
import {
  formatReservedDate,
  formatStartsIn,
  getMeetingPlace,
  getVisibleParticipants,
} from '../utils/meetingDetail.js';
import styles from './MeetingDetailPage.module.css';

// 회의 상태 → 공통 MeetingStatusBadge 상태. 끝난·취소된 회의는 배지 대신 글자로 쓴다.
const BADGE_STATUS = { SCHEDULED: 'scheduled', IN_PROGRESS: 'live' };

// 배지 옆 글자. 예정된 회의는 시작까지 남은 때를 쓴다. Figma에 예정만 있어 나머지는 정한 문구 · 확인 필요
function getStatusText(meeting) {
  if (meeting.status === 'SCHEDULED') return formatStartsIn(meeting.startAt);
  if (meeting.status === 'ENDED') return '종료된 회의';
  if (meeting.status === 'CANCELED') return '취소된 회의';
  return null;
}

// 불러오기 실패를 상태 코드로 나눈다. 공통 apiClient는 status와 원래 response를 함께 넘긴다.
function getLoadError(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 404) return 'notFound';
  if (status === 403) return 'forbidden';
  return 'error';
}

function InfoItem({ label, children }) {
  return (
    <div className={styles.infoItem}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>{children}</dd>
    </div>
  );
}

export default function MeetingDetailPage() {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelingMeeting, setCancelingMeeting] = useState(null);
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [invitationResponse, setInvitationResponse] = useState(null);
  // 숫자가 아닌 주소는 요청하지 않고 없는 회의로 본다.
  const isValidId = /^\d+$/.test(meetingId ?? '');
  const requestKey = `${meetingId}|${reloadKey}`;
  const [result, setResult] = useState({ key: null, status: 'loading', meeting: null });
  // 수정·취소는 주최자만 할 수 있다. 로그인 사용자를 못 불러오면 두 버튼을 숨긴다.
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    let active = true;
    getReservationHost()
      .then((user) => {
        if (active) setCurrentUserId(user.id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isValidId) return undefined;
    let active = true;
    getMeetingDetail(meetingId)
      .then((meeting) => {
        if (active) setResult({ key: requestKey, status: 'done', meeting });
      })
      .catch((error) => {
        if (active) setResult({ key: requestKey, status: getLoadError(error), meeting: null });
      });
    return () => {
      active = false;
    };
  }, [isValidId, meetingId, requestKey]);

  let status = 'loading';
  if (!isValidId) status = 'notFound';
  else if (result.key === requestKey) status = result.status;

  // 앱 안에서 들어왔으면 이전 화면으로, 주소로 바로 열었으면 전체 회의 목록으로 간다.
  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/meetings');
  }

  const header = <PageHeader inline title="회의 상세" onBack={goBack} />;

  if (status !== 'done') {
    return (
      <div className={styles.page}>
        {header}
        <Card>{renderState(status, () => setReloadKey((previous) => previous + 1), () => navigate('/meetings'))}</Card>
      </div>
    );
  }

  const { meeting } = result;
  const participants = getVisibleParticipants(meeting.participants);
  const host = participants.find((participant) => participant.role === 'HOST');
  // 알림은 예약할 때 초대한 참여자마다 보낸다. 나중에 거절·취소돼도 이미 보냈으므로 빼기 전 목록으로 판단한다.
  // 응답에 알림 전송 결과가 없어, 초대한 참여자가 있으면 보냈다고 본다(서버 알림 저장 실패는 알 수 없다).
  const hasInvitees = meeting.participants.some((participant) => participant.role !== 'HOST');
  const date = meeting.startAt.slice(0, 10);
  const statusText = getStatusText(meeting);
  const place = getMeetingPlace(meeting);
  const canCancel = canCancelMeeting(meeting, currentUserId);
  // 백엔드와 같이 주최자에게만, 끝나거나 취소되지 않은 회의에만 수정 버튼을 표시한다.
  const canEdit = currentUserId === meeting.hostId && ['SCHEDULED', 'IN_PROGRESS'].includes(meeting.status);
  const currentParticipant = meeting.participants.find((participant) => participant.memberId === currentUserId);
  const canRespondToInvitation = currentParticipant?.role === 'ATTENDEE'
    && currentParticipant.inviteStatus === 'PENDING'
    && meeting.status === 'SCHEDULED';

  return (
    <div className={styles.page}>
      {header}
      <Card>
        <div className={styles.titleArea}>
          <div className={styles.badges}>
            {BADGE_STATUS[meeting.status] && <MeetingStatusBadge status={BADGE_STATUS[meeting.status]} />}
            {statusText && <span className={styles.statusText}>{statusText}</span>}
            <InvitationStatusBadge inviteStatus={currentParticipant?.inviteStatus} />
          </div>
          <div className={styles.titleRow}>
            <EventDot color={(meeting.eventColor ?? 'GRAY').toLowerCase()} />
            <h2 className={styles.meetingTitle}>{meeting.title}</h2>
          </div>
          <p className={styles.reservedDate}>{formatReservedDate(meeting.createdAt)} 예약</p>
        </div>

        <dl className={styles.infoList}>
          <div className={styles.infoRow}>
            <InfoItem label="일시">
              {formatPreviewDateTime(date, meeting.startAt.slice(11, 16), meeting.endAt.slice(11, 16))}
            </InfoItem>
            <InfoItem label="참여자">
              <ul className={styles.chips}>
                {participants.map((participant) => (
                  <li key={participant.memberId}>
                    <AttendeeChip name={participant.name} isHost={participant.role === 'HOST'} />
                  </li>
                ))}
              </ul>
            </InfoItem>
          </div>
          <div className={styles.infoRow}>
            <InfoItem label="장소">
              <span className={styles.placeType}>{place.type}</span> · {place.name}
            </InfoItem>
          </div>
          <div className={styles.infoRow}>
            <InfoItem label="주최자">{host?.name ?? '-'}</InfoItem>
            {/* 초대한 참여자가 없을 때의 문구는 Figma에 없어 정한 값 · 확인 필요 */}
            <InfoItem label="알림">{hasInvitees ? '초대 알림 전송 완료' : '초대한 참여자 없음'}</InfoItem>
          </div>
        </dl>

        <section className={styles.agenda} aria-labelledby="meeting-agenda-title">
          <h3 id="meeting-agenda-title" className={styles.agendaTitle}>회의 내용</h3>
          {/* 회의 내용이 없을 때의 문구는 Figma에 없어 정한 값 · 확인 필요 */}
          <p className={meeting.agenda ? styles.agendaText : styles.agendaEmpty}>
            {meeting.agenda || '등록된 회의 내용이 없습니다.'}
          </p>
        </section>

        <div className={styles.actions}>
          {canRespondToInvitation && (
            <>
              <Button variant="dangerOutline" size="lg" onClick={() => setInvitationResponse('DECLINED')}>
                초대 거절
              </Button>
              <Button size="lg" onClick={() => setInvitationResponse('ACCEPTED')}>
                초대 수락
              </Button>
            </>
          )}
          {canCancel && (
            <Button variant="dangerOutline" size="lg" onClick={() => setCancelingMeeting(meeting)}>
              회의 예약 취소
            </Button>
          )}
          {canEdit && (
            <Button variant="secondary" size="lg" onClick={() => setEditingMeeting(meeting)}>
              회의 수정
            </Button>
          )}
          <Button size="lg" onClick={() => navigate(`/calendar?month=${date.slice(0, 7)}`)}>
            캘린더에서 보기
          </Button>
        </div>
      </Card>
      {canCancel && cancelingMeeting === meeting && (
        <MeetingCancelModal
          meeting={meeting}
          onClose={() => setCancelingMeeting(null)}
          onCanceled={() => {
            setCancelingMeeting(null);
            navigate('/meetings', { replace: true });
          }}
        />
      )}
      {canEdit && editingMeeting === meeting && (
        <MeetingEditModal
          meeting={meeting}
          onClose={() => setEditingMeeting(null)}
          onSaved={() => {
            setEditingMeeting(null);
            setReloadKey((previous) => previous + 1);
          }}
        />
      )}
      {canRespondToInvitation && invitationResponse && (
        <InvitationResponseDialog
          meeting={meeting}
          response={invitationResponse}
          onClose={() => setInvitationResponse(null)}
          onAccepted={() => {
            setInvitationResponse(null);
            setReloadKey((previous) => previous + 1);
          }}
          onDeclined={() => navigate(`/calendar?month=${date.slice(0, 7)}`, { replace: true })}
        />
      )}
    </div>
  );
}

// 불러오는 중·없는 회의·권한 없음·실패. Figma에 없는 상태라 정한 문구 · 확인 필요
function renderState(status, onRetry, onGoList) {
  if (status === 'loading') {
    return (
      <p className={styles.loading} role="status">
        회의 정보를 불러오는 중입니다.
      </p>
    );
  }
  const listButton = (
    <Button variant="secondary" size="md" onClick={onGoList}>
      전체 회의 목록
    </Button>
  );
  if (status === 'notFound') {
    return <EmptyState title="회의를 찾을 수 없습니다." description="주소가 잘못되었거나 삭제된 회의일 수 있습니다." action={listButton} />;
  }
  if (status === 'forbidden') {
    return <EmptyState title="이 회의를 볼 수 있는 권한이 없습니다." description="주최자와 초대받은 참여자만 볼 수 있습니다." action={listButton} />;
  }
  return (
    <div role="alert">
      <EmptyState
        title="회의 정보를 불러오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
        action={
          <Button variant="secondary" size="md" onClick={onRetry}>
            다시 불러오기
          </Button>
        }
      />
    </div>
  );
}

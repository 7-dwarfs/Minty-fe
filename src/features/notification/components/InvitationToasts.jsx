import { useEffect, useState } from 'react';
import Toast from '@/shared/components/Toast';
import { getMeetingDetail } from '@/features/schedule/api/meetingApi.js';
import styles from './InvitationToasts.module.css';

const dateFormatter = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });

function getDescription(meeting) {
  const start = dateFormatter.format(new Date(meeting.startAt));
  const end = meeting.startAt.slice(0, 10) === meeting.endAt.slice(0, 10) ? '' : `${dateFormatter.format(new Date(meeting.endAt))} `;
  return `${meeting.title} · ${start} ${meeting.startAt.slice(11, 16)} ~ ${end}${meeting.endAt.slice(11, 16)}`;
}

function InvitationToast({ notification, onDismiss }) {
  const [meeting, setMeeting] = useState(null);
  useEffect(() => {
    if (!notification.meetingId) return undefined;
    let active = true;
    getMeetingDetail(notification.meetingId).then(
      (detail) => { if (active) setMeeting(detail); },
      () => { /* 상세 조회가 실패해도 서버의 초대 문구와 닫기는 유지한다. */ },
    );
    return () => { active = false; };
  }, [notification.meetingId]);
  const host = meeting?.participants.find((participant) => participant.role === 'HOST');
  return (
    <Toast
      title={host ? `${host.name}님이 회의에 초대했습니다` : notification.message}
      description={meeting ? getDescription(meeting) : undefined}
      onClose={() => onDismiss(notification.notificationId)}
      closeLabel="회의 초대 알림 닫기"
    />
  );
}

// 연속 초대는 하나씩 보여 준다. 닫으면 다음 초대를 표시하며 중간 초대를 버리지 않는다.
export default function InvitationToasts({ notifications, onDismiss }) {
  const invitation = notifications[0];
  if (!invitation) return null;
  return (
    <div className={styles.position}>
      <InvitationToast key={invitation.notificationId} notification={invitation} onDismiss={onDismiss} />
    </div>
  );
}

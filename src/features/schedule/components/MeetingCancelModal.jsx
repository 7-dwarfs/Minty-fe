import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge';
import { cancelMeeting } from '../api/meetingApi.js';
import { getMeetingPlace, getVisibleParticipants } from '../utils/meetingDetail.js';
import { getMeetingCancelError } from '../utils/meetingCancel.js';
import styles from './MeetingCancelModal.module.css';

const dateFormatter = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });

function formatDateTime(startAt, endAt) {
  const startDate = dateFormatter.format(new Date(startAt));
  const endDate = startAt.slice(0, 10) === endAt.slice(0, 10) ? '' : `${dateFormatter.format(new Date(endAt))} `;
  return `${startDate} ${startAt.slice(11, 16)} - ${endDate}${endAt.slice(11, 16)}`;
}

// Figma 748:6142. 실제 취소는 주최자가 「회의 취소」를 확정했을 때만 요청한다.
export default function MeetingCancelModal({ meeting, onClose, onCanceled }) {
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState('');
  const cancelingRef = useRef(false);
  const mountedRef = useRef(false);
  const place = getMeetingPlace(meeting);
  const participants = getVisibleParticipants(meeting.participants);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  function close() {
    if (!cancelingRef.current) onClose();
  }

  async function confirm() {
    if (cancelingRef.current) return;
    cancelingRef.current = true;
    setCanceling(true);
    setError('');
    try {
      await cancelMeeting(meeting.meetingId);
    } catch (requestError) {
      if (!mountedRef.current) return;
      cancelingRef.current = false;
      setCanceling(false);
      setError(getMeetingCancelError(requestError));
      return;
    }
    // 취소 성공 뒤 화면 이동은 부모가 처리하며, 취소 요청 실패와 구분한다.
    if (mountedRef.current) onCanceled();
  }

  return (
    <ConfirmDialog
      open
      variant="meeting"
      busy={canceling}
      tone="danger"
      title="회의를 취소하시겠습니까?"
      description="취소하면 참여자에게 취소 알림이 전송됩니다."
      cancelLabel="닫기"
      confirmLabel={canceling ? '취소 중…' : '회의 취소'}
      onClose={close}
      onConfirm={confirm}
    >
      <div className={styles.content}>
        <MeetingStatusBadge status={meeting.status === 'IN_PROGRESS' ? 'live' : 'scheduled'} />
        <h3 className={styles.title}>{meeting.title}</h3>
        <dl className={styles.details}>
          <div className={styles.row}>
            <dt>일시</dt>
            <dd>{formatDateTime(meeting.startAt, meeting.endAt)}</dd>
          </div>
          <div className={styles.row}>
            <dt>장소</dt>
            <dd>{place.type} · {place.name}</dd>
          </div>
          <div className={styles.row}>
            <dt>참여자</dt>
            <dd>{participants.map((participant) => participant.name).join(', ')}</dd>
          </div>
        </dl>
        {canceling && <p className={styles.status} role="status">회의를 취소하는 중입니다.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    </ConfirmDialog>
  );
}

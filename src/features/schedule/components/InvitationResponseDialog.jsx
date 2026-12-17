import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import { respondToInvitation } from '../api/invitationApi.js';

export default function InvitationResponseDialog({ meeting, response, onClose, onAccepted, onDeclined }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const isAccepting = response === 'ACCEPTED';

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  async function confirm() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await respondToInvitation(meeting.meetingId, response);
      if (!mountedRef.current) return;
      if (isAccepting) onAccepted();
      else onDeclined();
    } catch {
      if (!mountedRef.current) return;
      busyRef.current = false;
      setBusy(false);
      setError('초대에 응답하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  return (
    <ConfirmDialog
      open
      variant="meeting"
      busy={busy}
      tone={isAccepting ? 'primary' : 'danger'}
      title={isAccepting ? '회의 초대를 수락하시겠습니까?' : '회의 초대를 거절하시겠습니까?'}
      description={isAccepting ? '수락하면 캘린더에 일정이 표시됩니다.' : '거절하면 캘린더에서 일정이 사라집니다.'}
      cancelLabel="닫기"
      confirmLabel={busy ? '처리 중…' : isAccepting ? '초대 수락' : '초대 거절'}
      onClose={onClose}
      onConfirm={confirm}
    >
      <div>
        <p>{meeting.title}</p>
        {error && <p role="alert">{error}</p>}
      </div>
    </ConfirmDialog>
  );
}

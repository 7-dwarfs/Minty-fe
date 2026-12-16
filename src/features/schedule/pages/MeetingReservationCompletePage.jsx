import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import AttendeeChip from '@/shared/components/AttendeeChip';
import Button from '@/shared/components/Button';
import Card from '@/shared/components/Card';
import Icon from '@/shared/components/Icon';
import { meetingDetailPath } from '@/routes.js';
import { formatPreviewDateTime } from '../utils/reservation.js';
import styles from './MeetingReservationCompletePage.module.css';

export default function MeetingReservationCompletePage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const headingRef = useRef(null);
  const reservation = state?.reservation;

  useEffect(() => { headingRef.current?.focus(); }, []);

  // 완료 정보는 성공한 요청의 history state로만 전달한다. 새로고침은 POST를 다시 보내지 않는다.
  if (!reservation?.meeting?.meetingId) return <Navigate to="/meetings/new" replace />;

  const { meeting, attendees, hostId } = reservation;
  const date = meeting.startAt.slice(0, 10);
  const dateTime = formatPreviewDateTime(date, meeting.startAt.slice(11, 16), meeting.endAt.slice(11, 16));
  const place = meeting.meetingRoomId
    ? `내부 회의 · ${meeting.meetingRoomName}`
    : `외부 회의 · ${meeting.location}`;

  return (
    <section className={styles.page} aria-labelledby="reservation-complete-title">
      <div className={styles.hero}>
        <div className={styles.successIcon}><Icon name="check" size={48} /></div>
        <h1 id="reservation-complete-title" className={styles.title} ref={headingRef} tabIndex={-1}>
          회의 예약이 완료되었습니다
        </h1>
        <p className={styles.description}>예약한 회의 정보를 확인해 주세요.</p>
      </div>

      <div className={styles.information}>
        <Card noShadow>
          <dl className={styles.rows}>
            <div className={styles.row}>
              <dt className={styles.label}>회의명</dt>
              <dd className={[styles.value, styles.meetingTitle].join(' ')}>{meeting.title}</dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.label}>일시</dt>
              <dd className={styles.value}>{dateTime}</dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.label}>참여자 ({attendees.length}명)</dt>
              <dd className={styles.value}>
                <ul className={styles.chips}>
                  {attendees.map((attendee) => (
                    <li key={attendee.id}><AttendeeChip name={attendee.name} isHost={attendee.id === hostId} /></li>
                  ))}
                </ul>
              </dd>
            </div>
            <div className={styles.row}>
              <dt className={styles.label}>장소</dt>
              <dd className={styles.value}>
                {place}
                {meeting.locationDetail && <p className={styles.detail}>{meeting.locationDetail}</p>}
              </dd>
            </div>
            <div className={[styles.row, styles.notification].join(' ')}>
              <dt className={styles.label}>알림</dt>
              <dd className={styles.value}>초대 알림 전송 완료</dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className={styles.actions}>
        <Button variant="secondary" size="lg" fullWidth onClick={() => navigate(`/calendar?month=${date.slice(0, 7)}`)}>
          캘린더에서 보기
        </Button>
        <Button size="lg" fullWidth onClick={() => navigate(meetingDetailPath(meeting.meetingId))}>
          회의 상세 보기
        </Button>
      </div>
    </section>
  );
}

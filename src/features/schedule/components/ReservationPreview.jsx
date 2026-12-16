import AttendeeChip from '@/shared/components/AttendeeChip';
import Card from '@/shared/components/Card';
import { formatPreviewDateTime } from '../utils/reservation.js';
import styles from './ReservationPreview.module.css';

// 실시간 미리보기 패널(Figma Panel / 실시간 미리보기 + Preview / 회의 카드). 폼에 입력한 내용을 바로 보여 준다.
// form: 회의 예약 폼 값 · hostId: 주최자 id(칩에 주최자 표시) · isEmpty: 아무것도 입력하지 않았는지(빈 안내를 보여 준다)
// inviteeCount: 초대 알림을 받을 참여자 수(주최자 제외). 0명이면 안내 문구를 숨긴다
// compact: 모바일(767 이하)에서 카드 안쪽 여백을 16으로 줄인다
export default function ReservationPreview({ form, hostId, isEmpty, inviteeCount, compact = false }) {
  return (
    <Card padding={compact ? 'sm' : 'md'}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 className={styles.title}>실시간 미리보기</h2>
          <p className={styles.description}>작성한 내용이 바로 반영됩니다.</p>
        </div>
        {isEmpty ? (
          <div className={styles.empty}>
            <p className={styles.emptyText}>입력하면 여기에 미리 보입니다</p>
          </div>
        ) : (
          <MeetingCard form={form} hostId={hostId} />
        )}
        {inviteeCount > 0 && (
          <p className={styles.notice}>예약하면 참여자 {inviteeCount}명에게 초대 알림이 전송됩니다.</p>
        )}
      </div>
    </Card>
  );
}

// 비어 있는 항목은 Figma처럼 「미입력·미선택」으로 보여 주고, 회의 내용은 비어 있으면 줄을 숨긴다.
function MeetingCard({ form, hostId }) {
  const title = form.title.trim() || '회의명 미입력';
  const agenda = form.agenda.trim();

  return (
    <div className={styles.card}>
      <div className={styles.top}>
        <p className={styles.meetingTitle}>
          {/* 회의 예약 단계에는 일정 색이 없어 Figma처럼 기본 회색 점이다 */}
          <span className={styles.dot} aria-hidden="true" />
          {title}
        </p>
        <p className={styles.dateTime}>{formatPreviewDateTime(form.date, form.startTime, form.endTime)}</p>
      </div>
      <hr className={styles.divider} />
      <dl className={styles.rows}>
        <div className={styles.row}>
          <dt className={styles.label}>참여자</dt>
          {/* 고른 참여자를 모두 보여 주고 넘치면 줄을 바꾼다(캘린더처럼 +N명으로 줄이지 않는다) */}
          <dd className={styles.value}>
            <ul className={styles.chips}>
              {form.attendees.map((attendee) => (
                <li key={attendee.id}>
                  <AttendeeChip name={attendee.name} isHost={attendee.id === hostId} />
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className={styles.row}>
          <dt className={styles.label}>장소</dt>
          <dd className={styles.value}>
            <PlaceText form={form} />
          </dd>
        </div>
        {agenda && (
          <div className={styles.row}>
            <dt className={styles.label}>회의 내용</dt>
            <dd className={[styles.value, styles.agenda].join(' ')}>{agenda}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

// 내부 회의 · 회의실 이름 / 외부 회의 · 장소 이름, 상세 위치는 둘째 줄(Figma)
function PlaceText({ form }) {
  if (form.meetingType === 'internal') {
    return <p className={styles.text}>내부 회의 · {form.room ? form.room.name : '회의실 미선택'}</p>;
  }

  const detail = form.placeDetail.trim();
  return (
    <>
      <p className={styles.text}>외부 회의 · {form.place ? form.place.name : '장소 미선택'}</p>
      {detail && <p className={styles.subText}>{detail}</p>}
    </>
  );
}

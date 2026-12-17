import { forwardRef, useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import InvitationStatusBadge from '@/shared/components/InvitationStatusBadge';
import { formatDayTitle, formatMeetingPeriod, formatTime } from '../utils/calendar.js';
import EventChip from './EventChip.jsx';
import styles from './CalendarPopovers.module.css';

// 회의 상세 화면(담당 이슈 미정)이 생기면 true로 바꿔 [상세 보기]를 보인다.
const DETAIL_PAGE_READY = false;

const STATUS_LABELS = {
  SCHEDULED: '예정',
  IN_PROGRESS: '진행 중',
  ENDED: '종료',
};

const ALIGN_CLASS = {
  start: styles.alignStart,
  center: styles.alignCenter,
  end: styles.alignEnd,
};

// 팝오버 틀: 머리(제목·닫기)와 내용. 열리면 닫기 버튼에 포커스를 둔다.
const PopoverShell = forwardRef(function PopoverShell(
  { label, heading, top, bottomEdge, align, onClose, children },
  ref,
) {
  const popoverRef = useRef(null);
  const closeButtonRef = useRef(null);

  // 아래에 두면 캘린더 카드 밖으로 넘쳐 페이지 스크롤이 생기는 경우(마지막 주 등) 누른 요소 위로 올린다.
  // 위로 올려도 카드 위쪽을 넘으면 아래에 그대로 둔다.
  useLayoutEffect(() => {
    const element = popoverRef.current;
    const card = element?.closest('[role="grid"]');
    if (!element || !card) return;
    element.style.top = `${top}px`;
    const cardRect = card.getBoundingClientRect();
    const overflowsCard = element.getBoundingClientRect().bottom > cardRect.bottom;
    const flippedTop = bottomEdge - element.offsetHeight;
    const cellTopInCard = element.parentElement.getBoundingClientRect().top - cardRect.top;
    if (overflowsCard && cellTopInCard + flippedTop >= 0) {
      element.style.top = `${flippedTop}px`;
    }
  }, [top, bottomEdge]);

  function setRefs(node) {
    popoverRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={setRefs}
      role="dialog"
      aria-label={label}
      className={`${styles.popover} ${ALIGN_CLASS[align]}`}
    >
      <div className={styles.header}>
        {heading}
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.closeButton}
          aria-label="닫기"
          onClick={onClose}
        >
          <span className={styles.closeIcon} aria-hidden="true">
            close
          </span>
        </button>
      </div>
      {children}
    </div>
  );
});

// +N을 누르면 뜨는 그날 일정 목록
export const MeetingListPopover = forwardRef(function MeetingListPopover(
  { dateKey, meetings, top, bottomEdge, align, onClose, onSelectMeeting },
  ref,
) {
  const title = formatDayTitle(dateKey);
  return (
    <PopoverShell
      ref={ref}
      label={`${title} 일정`}
      heading={<h3 className={styles.dayTitle}>{title}</h3>}
      top={top}
      bottomEdge={bottomEdge}
      align={align}
      onClose={onClose}
    >
      <ul className={styles.list}>
        {meetings.map((meeting) => (
          <li key={meeting.meetingId} className={styles.listRow}>
            <time className={styles.time} dateTime={meeting.startAt}>
              {formatTime(meeting.startAt)}
            </time>
            <EventChip meeting={meeting} onClick={onSelectMeeting} />
          </li>
        ))}
      </ul>
    </PopoverShell>
  );
});

// 일정 칩을 누르면 뜨는 일정 정보. 상세 화면으로는 여기의 [상세 보기]로만 간다.
export const MeetingInfoPopover = forwardRef(function MeetingInfoPopover(
  { meeting, top, bottomEdge, align, onClose },
  ref,
) {
  const place = meeting.meetingRoomName ?? meeting.location ?? '-';
  return (
    <PopoverShell
      ref={ref}
      label={`${meeting.title} 일정 정보`}
      heading={
        <div className={styles.statusGroup}>
          <span className={`${styles.statusBadge} ${styles[`status${meeting.status}`] ?? ''}`}>
            {STATUS_LABELS[meeting.status] ?? meeting.status}
          </span>
          <InvitationStatusBadge inviteStatus={meeting.inviteStatus} />
        </div>
      }
      top={top}
      bottomEdge={bottomEdge}
      align={align}
      onClose={onClose}
    >
      <h3 className={styles.meetingTitle}>{meeting.title}</h3>
      <dl className={styles.infoList}>
        <div className={styles.infoRow}>
          <dt>일시</dt>
          <dd>{formatMeetingPeriod(meeting.startAt, meeting.endAt)}</dd>
        </div>
        <div className={styles.infoRow}>
          <dt>장소</dt>
          <dd>{place}</dd>
        </div>
        <div className={styles.infoRow}>
          <dt>주최자</dt>
          <dd>{meeting.hostName}</dd>
        </div>
      </dl>
      {DETAIL_PAGE_READY ? (
        <Link className={styles.detailLink} to={`/meetings/${meeting.meetingId}`}>
          상세 보기
        </Link>
      ) : null}
    </PopoverShell>
  );
});

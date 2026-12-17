import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import AttendeeChip from '@/shared/components/AttendeeChip';
import Button from '@/shared/components/Button';
import Card from '@/shared/components/Card';
import Select from '@/shared/components/Select';
import TextField from '@/shared/components/TextField';
import Textarea from '@/shared/components/Textarea';
import AttendeeSearch from '../components/AttendeeSearch.jsx';
import DateField from '../components/DateField.jsx';
import FormField from '../components/FormField.jsx';
import MeetingTypeOptions from '../components/MeetingTypeOptions.jsx';
import PlaceSearch from '../components/PlaceSearch.jsx';
import ReservationPreview from '../components/ReservationPreview.jsx';
import RoomSelect from '../components/RoomSelect.jsx';
import SelectedPlaceCard from '../components/SelectedPlaceCard.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import useMeetingRooms from '../hooks/useMeetingRooms.js';
import useParticipantConflicts from '../hooks/useParticipantConflicts.js';
import { createReservation, getReservationHost } from '../api/reservationApi.js';
import { toDateKey } from '../utils/calendar.js';
import {
  CONFLICT_CHECK_FAILED_MESSAGE,
  getConflictMessage,
  getConflictTimeRange,
  PARTICIPANT_CONFLICT_REASON,
} from '../utils/participantConflict.js';
import { buildReservationRequest, END_TIMES, START_TIMES } from '../utils/reservation.js';
import styles from './MeetingReservationPage.module.css';

// 사용자 조회가 끝나면 실제 주최자 정보로 교체한다.
const PENDING_HOST = { id: 'me', name: '주최자' };

// Figma 모바일(390) 화면: 767 이하. 카드 안쪽 16, 하단 버튼 전체 너비
const MOBILE_QUERY = '(max-width: 767px)';

// 고른 날짜가 오늘이고 시간이 지금 시각보다 이른지(#12 입력 검증).
// 예: 14:10이면 14:00은 지난 시간이고 14:30은 아니다.
function isPastTime(dateKey, time) {
  const now = new Date();
  if (dateKey !== toDateKey(now)) return false;
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return time < nowTime;
}

// 시간 목록. 지난 시간은 회색으로 두고 고를 수 없게 한다.
function buildTimeOptions(placeholder, times, dateKey) {
  return [
    { value: '', label: placeholder },
    ...times.map((time) => ({ value: time, label: time, disabled: isPastTime(dateKey, time) })),
  ];
}

const INITIAL_FORM = {
  title: '',
  date: '',
  startTime: '',
  endTime: '',
  attendees: [PENDING_HOST],
  meetingType: 'internal',
  room: null,
  place: null,
  placeDetail: '',
  agenda: '',
};

// DESIGN.md: 상세 위치·안내는 최대 30자
const PLACE_DETAIL_MAX_LENGTH = 30;

// 회의 내용은 최대 1000자. 팀이 정한 값으로, 백엔드 MeetingCreateRequestDTO.MAX_AGENDA_LENGTH와 같다.
const AGENDA_MAX_LENGTH = 1000;

// 회의 참여 인원은 주최자를 포함해 최대 15명. 팀이 정한 값으로, 백엔드 MeetingCreateRequestDTO.MAX_PARTICIPANTS,
// 실시간 회의 BroadcastRoom.MAX_VIEWER_COUNT와 같다.
const MAX_ATTENDEES = 15;
const ATTENDEES_FULL_MESSAGE = `주최자를 포함해 최대 ${MAX_ATTENDEES}명까지 초대할 수 있어요.`;

// 고른 회의실이 그 시간에 이미 예약됐을 때(Figma 회의 예약 페이지 - 회의실 시간 겹침 (409)).
// 서버 409 문구는 Figma와 달라 화면에서는 이 문구를 쓴다.
const ROOM_CONFLICT_MESSAGE = '이미 예약된 회의실입니다. 다른 회의실이나 시간을 선택해 주세요.';

// 서버가 수용 인원 초과로 거절할 때 보내는 문구(백엔드 MeetingErrorCode.MEETING_EXCEEDS_ROOM_CAPACITY).
// 오류 코드가 오지 않아 문구로 구분한다.
const SERVER_CAPACITY_REASON = '최대 인원이 회의실 수용 인원보다 많습니다.';

// 참여자 수가 회의실 수용 인원을 넘을 때. Figma에 없어 정한 문구 · 확인 필요
function getCapacityMessage(capacity) {
  return `참여자 수가 회의실 수용 인원(${capacity}명)을 넘습니다.`;
}

// 회의실 목록을 요청할 시간. 날짜·시작·종료를 모두 골랐고 순서가 맞을 때만 보낸다.
function getRoomTimeRange(form) {
  if (!form.date || !form.startTime || !form.endTime || form.endTime <= form.startTime) {
    return { startAt: null, endAt: null };
  }
  return { startAt: `${form.date}T${form.startTime}:00`, endAt: `${form.date}T${form.endTime}:00` };
}

// 고른 회의실을 지금 시간·인원으로 쓸 수 없는 이유. 빠진 값이 아니라 틀린 값이라 바로 보여 준다.
function getRoomError(room, attendeeCount) {
  if (!room) return undefined;
  if (room.available === false) return ROOM_CONFLICT_MESSAGE;
  if (attendeeCount > room.capacity) return getCapacityMessage(room.capacity);
  return undefined;
}

// 처음 상태에서 아무것도 바꾸지 않았는지. Figma는 빈 폼에서만 「회의 예약하기」를 비활성으로 두고,
// 실시간 미리보기도 이때만 빈 안내를 보여 준다.
function isUntouched(form) {
  return (
    form.title === '' &&
    form.date === '' &&
    form.startTime === '' &&
    form.endTime === '' &&
    form.attendees.length === 1 &&
    form.meetingType === 'internal' &&
    form.room === null &&
    form.place === null &&
    form.placeDetail === '' &&
    form.agenda === ''
  );
}

function validateReservation(form, hostId, roomError) {
  const errors = {};

  if (form.title.trim() === '') errors.title = '회의명을 입력해 주세요.';
  else if (form.title.trim().length > 100) errors.title = '회의명은 100자 이내로 입력해 주세요.';

  if (!form.date || !form.startTime || !form.endTime) {
    errors.dateTime = '회의 일시를 선택해 주세요.';
  } else {
    const timeOrderError = getTimeOrderError(form.startTime, form.endTime);
    if (timeOrderError) errors.dateTime = timeOrderError;
    else if (new Date(`${form.date}T${form.startTime}:00`) <= new Date()) {
      errors.dateTime = '회의 시작 시간은 현재 시간 이후로 설정해 주세요.';
    }
  }

  if (!form.attendees.some((attendee) => attendee.id !== hostId)) {
    errors.attendees = '참여자를 선택해 주세요.';
  }

  const hasLocation = form.meetingType === 'internal' ? Boolean(form.room) : Boolean(form.place);
  if (!hasLocation) {
    errors.location = '회의 장소를 선택해 주세요.';
  } else if (form.meetingType === 'internal' && roomError) {
    errors.location = roomError;
  }

  const agendaError = getAgendaError(form.agenda);
  if (agendaError) errors.agenda = agendaError;

  return errors;
}

// 시간 순서 오류. 빠진 값이 아니라 틀린 값이라 「회의 예약하기」를 누르기 전에도 두 시간을 고른 순간 바로 보여 준다.
function getTimeOrderError(startTime, endTime) {
  if (!startTime || !endTime) return undefined;
  return endTime <= startTime ? '종료 시간은 시작 시간 이후로 설정해 주세요.' : undefined;
}

// 회의 내용 글자 수 오류. maxLength로 입력을 막지만 한글을 조합하는 중에는 한도를 넘어 들어갈 수 있다.
// 이미 넘긴 상태라 「회의 예약하기」를 누르기 전에도 바로 보여 준다.
function getAgendaError(agenda) {
  return agenda.length > AGENDA_MAX_LENGTH ? '1,000자 이내로 입력해 주세요.' : undefined;
}

export default function MeetingReservationPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [host, setHost] = useState(null);
  const [hostError, setHostError] = useState('');
  const [hostRetry, setHostRetry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [roomServerError, setRoomServerError] = useState('');
  const [roomReloadKey, setRoomReloadKey] = useState(0);
  const [participantServerError, setParticipantServerError] = useState('');
  const [conflictReloadKey, setConflictReloadKey] = useState(0);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const hostId = host?.id ?? PENDING_HOST.id;

  // 내부 회의일 때만 회의실 목록을 부른다. 일시가 바뀌면 예약 가능 여부도 다시 받는다.
  const roomTimeRange = form.meetingType === 'internal' ? getRoomTimeRange(form) : { startAt: null, endAt: null };
  const roomList = useMeetingRooms(roomTimeRange.startAt, roomTimeRange.endAt, roomReloadKey);
  // 고른 회의실의 예약 가능 여부·수용 인원은 지금 시간의 목록 기준이다.
  const currentRoom = form.room ? (roomList.rooms.find((room) => room.id === form.room.id) ?? form.room) : null;
  const roomError = getRoomError(currentRoom, form.attendees.length);

  // 고른 시간에 다른 회의가 있는 참여자(주최자 포함). 주최자 정보를 받은 뒤에만 부른다(주최자 본인 겹침을 구분해야 해서).
  const inviteeIds = form.attendees.filter((attendee) => attendee.id !== hostId).map((attendee) => attendee.id);
  const participantConflicts = useParticipantConflicts(getConflictTimeRange(form), inviteeIds, conflictReloadKey, Boolean(host));
  const hasConflict = participantConflicts.conflicts.length > 0;
  // 조회가 실패해도 예약은 막지 않는다. 서버가 예약할 때 다시 확인해 409를 보낸다.
  const attendeeNotice =
    getConflictMessage(participantConflicts.conflicts, hostId) ||
    participantServerError ||
    (participantConflicts.status === 'error' ? CONFLICT_CHECK_FAILED_MESSAGE : undefined);

  const validationErrors = validationAttempted ? validateReservation(form, hostId, roomError) : {};
  const isAttendeesFull = form.attendees.length >= MAX_ATTENDEES;

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getReservationHost()
      .then((member) => {
        if (!active) return;
        setHost(member);
        setForm((previous) => ({
          ...previous,
          attendees: [member, ...previous.attendees.filter((attendee) =>
            attendee.id !== PENDING_HOST.id && attendee.id !== member.id)],
        }));
      })
      .catch(() => {
        if (active) setHostError('주최자 정보를 불러오지 못했습니다. 다시 시도해 주세요.');
      });
    return () => { active = false; };
  }, [hostRetry]);

  function updateForm(key, value) {
    setSubmitError('');
    setRoomServerError('');
    setParticipantServerError('');
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  // 시간을 먼저 고른 뒤 날짜를 오늘로 바꾸면 이미 지난 시간이 남을 수 있어, 그 시간은 지우고 다시 고르게 한다.
  function changeDate(date) {
    setRoomServerError('');
    setParticipantServerError('');
    setForm((previous) => ({
      ...previous,
      date,
      startTime: isPastTime(date, previous.startTime) ? '' : previous.startTime,
      endTime: isPastTime(date, previous.endTime) ? '' : previous.endTime,
    }));
  }

  function addAttendee(attendee) {
    setRoomServerError('');
    setParticipantServerError('');
    setForm((previous) =>
      previous.attendees.length >= MAX_ATTENDEES || previous.attendees.some((item) => item.id === attendee.id)
        ? previous
        : { ...previous, attendees: [...previous.attendees, attendee] },
    );
  }

  // 주최자는 칩에 ✕가 없어 뺄 수 없다.
  function removeAttendee(id) {
    setRoomServerError('');
    setParticipantServerError('');
    setForm((previous) => ({
      ...previous,
      attendees: previous.attendees.filter((attendee) => attendee.id === hostId || attendee.id !== id),
    }));
  }

  // 참여자 검색칸(공통 SearchField)이 안에 <form>을 쓰므로 화면 전체를 <form>으로 감싸지 않고,
  // 「회의 예약하기」 버튼이 검증하고 요청한다. ref로 같은 렌더 안의 연속 클릭도 막는다.
  async function handleSubmit() {
    if (submittingRef.current || !host || hasConflict) return;
    setValidationAttempted(true);
    setSubmitError('');
    setRoomServerError('');
    setParticipantServerError('');
    if (Object.keys(validateReservation(form, hostId, roomError)).length > 0) return;

    const submittedForm = form;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const meeting = await createReservation(buildReservationRequest(submittedForm, hostId));
      if (!mountedRef.current) return;
      navigate('/meetings/reservation-complete', {
        replace: true,
        state: { reservation: { meeting, attendees: submittedForm.attendees, hostId } },
      });
    } catch (error) {
      if (!mountedRef.current) return;
      const reason = error.response?.data?.data?.reason;
      // 폼에서 확인한 뒤 참여자에게 다른 회의가 생긴 경우다. 참여자 칸 아래에 서버 문구를 보여 주고,
      // 중복을 다시 조회해 누가 겹치는지 표시한다. 회의실 중복도 409라 문구로 먼저 구분한다.
      if (error.response?.status === 409 && reason === PARTICIPANT_CONFLICT_REASON) {
        setParticipantServerError(reason);
        setConflictReloadKey((previous) => previous + 1);
        return;
      }
      // 회의실을 고르고 예약하기 전 사이에 다른 사람이 먼저 예약했거나 수용 인원이 바뀐 경우다.
      // 회의실 칸 아래에 오류를 보여 주고, 목록을 다시 받아 지금 상태(사용 중·수용 인원)를 반영한다.
      if (submittedForm.meetingType === 'internal' && error.response?.status === 409) {
        setRoomServerError(ROOM_CONFLICT_MESSAGE);
        setRoomReloadKey((previous) => previous + 1);
        return;
      }
      if (submittedForm.meetingType === 'internal' && reason === SERVER_CAPACITY_REASON) {
        setRoomServerError(getCapacityMessage(currentRoom.capacity));
        setRoomReloadKey((previous) => previous + 1);
        return;
      }
      setSubmitError(reason || '회의를 예약하지 못했습니다. 입력 내용과 회의 목록을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>회의 예약하기</h1>
          <p className={styles.description}>온라인 또는 오프라인 회의 방식을 먼저 선택한 뒤 상세 일정을 입력하세요.</p>
        </div>
        <p className={styles.requiredNotice}>
          <span className={styles.requiredMark} aria-hidden="true">
            *
          </span>
          필수 입력
        </p>
      </div>

      <div className={styles.formColumn}>
        <Card padding={isMobile ? 'sm' : 'md'}>
          <fieldset className={[styles.form, styles.fields].join(' ')} disabled={isSubmitting} aria-busy={isSubmitting}>
            {!host && !hostError && <p className={styles.status} role="status">주최자 정보를 불러오는 중입니다.</p>}
            {hostError && (
              <div className={styles.submitError} role="alert">
                <p>{hostError}</p>
                <Button variant="secondary" onClick={() => {
                  setHostError('');
                  setHostRetry((previous) => previous + 1);
                }}>다시 불러오기</Button>
              </div>
            )}
            <TextField
              label="회의명"
              required
              placeholder="회의명을 입력해 주세요"
              value={form.title}
              onChange={(event) => updateForm('title', event.target.value)}
              error={validationErrors.title}
            />

            <FormField
              label="일시"
              required
              error={validationErrors.dateTime ?? getTimeOrderError(form.startTime, form.endTime)}
            >
              <div className={styles.dateTime}>
                <DateField value={form.date} onChange={changeDate} />
                <div className={styles.time}>
                  <Select
                    label="시작 시간"
                    icon="schedule"
                    options={buildTimeOptions('시작 시간', START_TIMES, form.date)}
                    value={form.startTime}
                    onChange={(event) => updateForm('startTime', event.target.value)}
                  />
                </div>
                <span className={styles.timeDivider} aria-hidden="true">
                  -
                </span>
                <div className={styles.time}>
                  <Select
                    label="종료 시간"
                    icon="schedule"
                    options={buildTimeOptions('종료 시간', END_TIMES, form.date)}
                    value={form.endTime}
                    onChange={(event) => updateForm('endTime', event.target.value)}
                  />
                </div>
              </div>
            </FormField>

            {/* 인원 수(1/15)와 최대 인원 문구는 Figma에 없어 정한 모양 · 확인 필요 */}
            <FormField
              label="참여자 초대"
              required
              count={`${form.attendees.length}/${MAX_ATTENDEES}`}
              countNote={isAttendeesFull ? ATTENDEES_FULL_MESSAGE : undefined}
              error={attendeeNotice}
            >
              <AttendeeSearch
                selectedIds={form.attendees.map((attendee) => attendee.id)}
                isFull={isAttendeesFull}
                onAdd={addAttendee}
                onRemove={removeAttendee}
                error={validationErrors.attendees}
              />
              <ul className={styles.attendees}>
                {form.attendees.map((attendee) => {
                  const isHost = attendee.id === hostId;
                  return (
                    <li key={attendee.id}>
                      <AttendeeChip
                        name={attendee.name}
                        isHost={isHost}
                        onRemove={isHost ? undefined : () => removeAttendee(attendee.id)}
                      />
                    </li>
                  );
                })}
              </ul>
            </FormField>

            <div className={styles.place}>
              <FormField label="회의 유형" required>
                {(labelId) => (
                  <MeetingTypeOptions
                    value={form.meetingType}
                    onChange={(value) => updateForm('meetingType', value)}
                    labelledBy={labelId}
                  />
                )}
              </FormField>
              {form.meetingType === 'internal' && (
                <FormField label="회의실" required error={validationErrors.location || roomServerError || roomError}>
                  {(labelId) => (
                    <RoomSelect
                      selectedRoom={form.room}
                      rooms={roomList.rooms}
                      status={roomList.status}
                      onChange={(room) => updateForm('room', room)}
                      labelledBy={labelId}
                    />
                  )}
                </FormField>
              )}
              {form.meetingType === 'external' && (
                <div className={styles.externalPlace}>
                  <div className={styles.externalFields}>
                    <FormField label="장소" required>
                      <PlaceSearch
                        onSelect={(place) => updateForm('place', place)}
                        error={validationErrors.location}
                      />
                    </FormField>
                    {/* placeholder 문구는 Figma에서 확인하지 못해 정한 값 · 확인 필요
                        Figma에 글자 수 카운터가 없어 TextField에 maxLength를 넘기지 않고(넘기면 카운터가 나온다)
                        입력값을 30자까지만 저장한다 */}
                    <TextField
                      label={
                        <>
                          상세 위치 · 안내<span className={styles.optional}>(선택)</span>
                        </>
                      }
                      placeholder="예: 2층 창가 자리"
                      value={form.placeDetail}
                      onChange={(event) =>
                        updateForm('placeDetail', event.target.value.slice(0, PLACE_DETAIL_MAX_LENGTH))
                      }
                    />
                  </div>
                  {form.place && <SelectedPlaceCard place={form.place} />}
                </div>
              )}
            </div>

            <Textarea
              label={
                <>
                  회의 내용<span className={styles.optional}>(선택)</span>
                </>
              }
              size="sm"
              placeholder="참석자와 공유할 내용을 입력해 주세요"
              maxLength={AGENDA_MAX_LENGTH}
              value={form.agenda}
              onChange={(event) => updateForm('agenda', event.target.value)}
              error={getAgendaError(form.agenda)}
            />

            {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
            <div className={styles.actions}>
              <p className={styles.saveNotice}>저장하면 캘린더에 일정이 등록됩니다.</p>
              <Button variant="secondary" size="lg" fullWidth={isMobile} onClick={() => navigate(-1)}>
                취소
              </Button>
              <Button size="lg" fullWidth={isMobile} disabled={isUntouched(form) || !host || isSubmitting || hasConflict} onClick={handleSubmit}>
                {isSubmitting ? '예약 중…' : '회의 예약하기'}
              </Button>
            </div>
          </fieldset>
        </Card>
      </div>

      <aside className={styles.previewColumn} aria-label="실시간 미리보기">
        <ReservationPreview
          form={form}
          hostId={hostId}
          isEmpty={isUntouched(form)}
          inviteeCount={form.attendees.filter((attendee) => attendee.id !== hostId).length}
          compact={isMobile}
        />
      </aside>
    </div>
  );
}

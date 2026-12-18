import { useId, useRef, useState } from 'react';
import AttendeeChip from '@/shared/components/AttendeeChip';
import Button from '@/shared/components/Button';
import EventSwatch from '@/shared/components/EventSwatch';
import Modal from '@/shared/components/Modal';
import Select from '@/shared/components/Select';
import TextField from '@/shared/components/TextField';
import Textarea from '@/shared/components/Textarea';
import { updateMeeting } from '../api/meetingApi.js';
import useMeetingRooms from '../hooks/useMeetingRooms.js';
import { getVisibleParticipants } from '../utils/meetingDetail.js';
import { buildMeetingChanges, createMeetingEditForm, getMeetingEditError, validateMeetingEdit } from '../utils/meetingEdit.js';
import { END_TIMES, isPastTime, START_TIMES } from '../utils/reservation.js';
import DateField from './DateField.jsx';
import FormField from './FormField.jsx';
import MeetingTypeOptions from './MeetingTypeOptions.jsx';
import PlaceSearch from './PlaceSearch.jsx';
import RoomSelect from './RoomSelect.jsx';
import SelectedPlaceCard from './SelectedPlaceCard.jsx';
import styles from './MeetingEditModal.module.css';
import timeSelectStyles from './timeSelect.module.css';

const COLORS = [
  ['MINT', '민트'], ['SKY', '하늘'], ['PURPLE', '보라'],
  ['PINK', '분홍'], ['AMBER', '노랑'], ['GRAY', '회색'],
];

// 시간 목록. 예약 폼처럼 오늘의 지난 시간은 목록에서 뺀다.
// 저장된 시각(예약 폼의 10분 간격 밖이거나 이미 지났어도)과 지금 고른 값은 잃지 않게 남긴다.
// 날짜를 바꿔 고른 값이 비면 안내 문구를 맨 앞에 둔다.
function timeOptions(placeholder, times, dateKey, selected, initial) {
  const values = [...new Set([...times.filter((time) => !isPastTime(dateKey, time)), initial, selected])]
    .filter(Boolean)
    .sort();
  return [
    ...(selected ? [] : [{ value: '', label: placeholder }]),
    ...values.map((value) => ({ value, label: value })),
  ];
}

// 열 때만 마운트한다. 취소 후 다시 열면 서버에서 받은 회의 정보로 새 폼을 만든다.
export default function MeetingEditModal({ meeting, onClose, onSaved }) {
  const titleId = useId();
  const [initialForm] = useState(() => createMeetingEditForm(meeting));
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [roomReload, setRoomReload] = useState(0);
  const savingRef = useRef(false);
  const participants = getVisibleParticipants(meeting.participants);
  const host = participants.find((participant) => participant.role === 'HOST');
  const isInternal = form.meetingType === 'internal';
  const startAt = `${form.date}T${form.startTime}:00`;
  const endAt = `${form.endDate}T${form.endTime}:00`;
  const hasTime = isInternal && form.date && form.endDate && form.startTime && form.endTime && endAt > startAt;
  const roomState = useMeetingRooms(hasTime ? startAt : null, hasTime ? endAt : null, roomReload);
  // 회의실 목록에는 자기 예약도 포함된다. 현재 회의실의 최종 겹침 검사는 자기를 제외하는 PATCH에 맡긴다.
  const rooms = roomState.rooms.map((room) => room.id === meeting.meetingRoomId ? { ...room, available: true } : room);
  const selectedRoom = rooms.find((room) => room.id === form.room?.id) ?? form.room;
  const changes = buildMeetingChanges(form, meeting);

  function change(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors({});
    setSaveError('');
  }

  // 날짜를 오늘로 바꾸면 이미 지난 시간이 남을 수 있어, 그 시간은 지우고 다시 고르게 한다(예약 폼과 같은 동작).
  function changeDate(date) {
    setForm((previous) => {
      const endDate = previous.date === previous.endDate ? date : previous.endDate;
      return {
        ...previous,
        date,
        endDate,
        startTime: isPastTime(date, previous.startTime) ? '' : previous.startTime,
        endTime: isPastTime(endDate, previous.endTime) ? '' : previous.endTime,
      };
    });
    setErrors({});
    setSaveError('');
  }

  function close() {
    if (!savingRef.current) onClose();
  }

  // 장소 검색칸(공통 SearchField)이 안에 <form>을 쓰므로 모달을 <form>으로 감싸지 않는다(예약 화면과 같은 방식).
  // 감싸면 검색칸의 Enter가 바깥 form까지 제출해 페이지가 새로고침된다. 「변경사항 저장」 버튼이 검증하고 요청한다.
  async function save() {
    if (savingRef.current) return;
    const nextErrors = validateMeetingEdit({ ...form, room: selectedRoom }, meeting);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !Object.keys(changes).length) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      await updateMeeting(meeting.meetingId, changes);
    } catch (error) {
      setSaveError(getMeetingEditError(error));
      setRoomReload((previous) => previous + 1);
      savingRef.current = false;
      setSaving(false);
      return;
    }
    // 상세 재조회 실패는 저장 실패와 구분한다. 부모 화면이 다시 불러오는 상태를 표시한다.
    savingRef.current = false;
    onSaved();
  }

  return (
    <Modal
      open
      onClose={close}
      labelledBy={titleId}
      size="edit"
      fullScreenOnMobile
      footer={
        <div className={styles.footer}>
          {/* Figma는 「일시 또는 장소를 변경하면…」이지만 BE는 모든 수정에 알림을 보낸다(7-dwarfs/Minty-be#160) */}
          <p className={styles.note}>회의를 수정하면 참여자에게 변경 알림이 전송됩니다.</p>
          <div className={styles.buttons}>
            <Button variant="secondary" size="lg" disabled={saving} onClick={close}>취소</Button>
            <Button size="lg" disabled={saving || !Object.keys(changes).length} onClick={save}>
              {saving ? '저장 중…' : '변경사항 저장'}
            </Button>
          </div>
        </div>
      }
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>회의 수정</h2>
        <p className={styles.subtitle}>{meeting.title} · {host?.name ?? '주최자'} 주최</p>
      </header>
      <div aria-busy={saving}>
        <fieldset disabled={saving} className={styles.fields}>
          <legend className={styles.srOnly}>회의 정보 수정</legend>
          <div className={styles.columns}>
            <div className={styles.column}>
              <TextField label="회의명" required value={form.title} onChange={(event) => change('title', event.target.value)} error={errors.title} />
              <FormField label="일시" required error={errors.time}>
                <DateField value={form.date} onChange={changeDate} fullWidth />
                {meeting.startAt.slice(0, 10) !== meeting.endAt.slice(0, 10) && (
                  <DateField label="종료 날짜" value={form.endDate} onChange={(value) => change('endDate', value)} fullWidth />
                )}
                <div className={styles.times}>
                  <div className={timeSelectStyles.time}>
                    <Select label="시작 시간" icon="schedule" value={form.startTime} options={timeOptions('시작 시간', START_TIMES, form.date, form.startTime, initialForm.startTime)} onChange={(event) => change('startTime', event.target.value)} />
                  </div>
                  <span aria-hidden="true">-</span>
                  <div className={timeSelectStyles.time}>
                    <Select label="종료 시간" icon="schedule" value={form.endTime} options={timeOptions('종료 시간', END_TIMES, form.endDate, form.endTime, initialForm.endTime)} onChange={(event) => change('endTime', event.target.value)} />
                  </div>
                </div>
              </FormField>
              <FormField label="참여자">
                <ul className={styles.attendees}>
                  {participants.map((participant) => (
                    <li key={participant.memberId}><AttendeeChip name={participant.name} isHost={participant.role === 'HOST'} /></li>
                  ))}
                </ul>
                <p className={styles.note}>참여자 목록은 이 화면에서 변경할 수 없습니다.</p>
              </FormField>
              <TextField label="최대 참여 인원" type="number" required min={participants.length || 1} max={15} step={1} value={form.maxParticipants} onChange={(event) => change('maxParticipants', event.target.value)} error={errors.maxParticipants} />
              <FormField label="캘린더 표시 색상">
                <div className={styles.colors}>
                  {COLORS.map(([color, label]) => <EventSwatch key={color} color={color.toLowerCase()} label={label} selected={form.eventColor === color} onClick={() => change('eventColor', color)} />)}
                </div>
              </FormField>
            </div>
            <div className={styles.column}>
              <FormField label="회의 유형" required>
                {(labelledBy) => <MeetingTypeOptions value={form.meetingType} onChange={(value) => change('meetingType', value)} labelledBy={labelledBy} />}
              </FormField>
              {isInternal ? (
                <FormField label="회의실" required error={errors.place}>
                  {(labelledBy) => <RoomSelect labelledBy={labelledBy} selectedRoom={selectedRoom} rooms={rooms} status={roomState.status} onChange={(value) => change('room', value)} />}
                </FormField>
              ) : (
                <>
                  <FormField label="장소" required>
                    <PlaceSearch initialQuery={form.place?.name} error={errors.place} onSelect={(value) => change('place', value)} />
                  </FormField>
                  {form.place && <SelectedPlaceCard place={form.place} compact />}
                  <TextField label={<>상세 위치 · 안내<span className={styles.optional}>(선택)</span></>} value={form.placeDetail} onChange={(event) => change('placeDetail', event.target.value)} error={errors.placeDetail} />
                </>
              )}
              <Textarea label={<>회의 내용<span className={styles.optional}>(선택)</span></>} size="md" maxLength={1000} value={form.agenda} onChange={(event) => change('agenda', event.target.value)} error={errors.agenda} />
            </div>
          </div>
        </fieldset>
        {saveError && <p className={styles.error} role="alert">{saveError}</p>}
      </div>
    </Modal>
  );
}

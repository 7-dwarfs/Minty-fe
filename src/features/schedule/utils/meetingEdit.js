import { getVisibleParticipants } from './meetingDetail.js';

export function createMeetingEditForm(meeting) {
  return {
    title: meeting.title,
    date: meeting.startAt.slice(0, 10),
    endDate: meeting.endAt.slice(0, 10),
    startTime: meeting.startAt.slice(11, 16),
    endTime: meeting.endAt.slice(11, 16),
    meetingType: meeting.meetingRoomId != null ? 'internal' : 'external',
    room: meeting.meetingRoomId != null ? { id: meeting.meetingRoomId, name: meeting.meetingRoomName } : null,
    place: meeting.location ? { name: meeting.location } : null,
    placeDetail: meeting.locationDetail ?? '',
    maxParticipants: String(meeting.maxParticipants),
    agenda: meeting.agenda ?? '',
    eventColor: meeting.eventColor ?? 'GRAY',
  };
}

// 시각을 건드리지 않았으면 서버 값(초 단위 포함)을 그대로 보존한다.
export function buildMeetingChanges(form, meeting) {
  const initial = createMeetingEditForm(meeting);
  const changes = {};
  for (const key of ['title', 'agenda']) {
    const value = form[key].trim();
    if (form[key] !== initial[key]) changes[key] = value;
  }
  if (form.date !== initial.date || form.startTime !== initial.startTime) {
    changes.startAt = `${form.date}T${form.startTime}:00`;
  }
  if (form.endDate !== initial.endDate || form.endTime !== initial.endTime) {
    changes.endAt = `${form.endDate}T${form.endTime}:00`;
  }
  if (Number(form.maxParticipants) !== meeting.maxParticipants) changes.maxParticipants = Number(form.maxParticipants);
  if (form.eventColor !== initial.eventColor) changes.eventColor = form.eventColor;

  if (form.meetingType === 'internal') {
    if (form.room?.id !== meeting.meetingRoomId) changes.meetingRoomId = form.room?.id;
  } else if (initial.meetingType !== 'external' || form.place?.name !== initial.place?.name || form.placeDetail.trim() !== initial.placeDetail) {
    // 상세 위치만 바꿔도 location을 함께 보내야 서버가 외부 장소 변경을 적용한다.
    // 서버는 location을 받으면 상세 위치를 함께 받은 값으로 바꾸므로, 비울 때는 locationDetail을 빼서 null로 만든다.
    // 빈 문자열을 보내면 DB 제약(ck_meetings_location_detail)에 걸려 500이 난다.
    changes.location = form.place?.name;
    const placeDetail = form.placeDetail.trim();
    if (placeDetail) changes.locationDetail = placeDetail;
  }
  return changes;
}

export function validateMeetingEdit(form, meeting, now = new Date()) {
  const errors = {};
  const changes = buildMeetingChanges(form, meeting);
  if (!form.title.trim()) errors.title = '회의명을 입력해 주세요.';
  else if (form.title.trim().length > 100) errors.title = '회의명은 100자 이내로 입력해 주세요.';
  const startAt = changes.startAt ?? meeting.startAt;
  const endAt = changes.endAt ?? meeting.endAt;
  if (!form.date || !form.endDate || !form.startTime || !form.endTime || !Number.isFinite(Date.parse(startAt)) || !Number.isFinite(Date.parse(endAt)) || new Date(endAt) <= new Date(startAt)) {
    errors.time = '종료 시간을 시작 시간보다 늦게 선택해 주세요.';
  } else if (changes.startAt && new Date(startAt) <= now) {
    errors.time = '시작 시간을 현재 시각 이후로 선택해 주세요.';
  }
  const count = Number(form.maxParticipants);
  const participants = getVisibleParticipants(meeting.participants);
  if (!Number.isInteger(count) || count < Math.max(1, participants.length) || count > 15) {
    errors.maxParticipants = `최대 참여 인원은 현재 참여자 수(${participants.length}명) 이상, 15명 이하로 입력해 주세요.`;
  }
  if (form.meetingType === 'internal') {
    if (!form.room) errors.place = '회의실을 선택해 주세요.';
    else if (count > form.room.capacity) errors.place = `회의실 수용 인원(${form.room.capacity}명)을 넘습니다.`;
  } else {
    if (!form.place?.name) errors.place = '회의 장소를 선택해 주세요.';
    else if (form.place.name.length > 255) errors.place = '회의 장소는 255자 이내로 입력해 주세요.';
    if (form.placeDetail.length > 255) errors.placeDetail = '상세 위치는 255자 이내로 입력해 주세요.';
  }
  if (form.agenda.length > 1000) errors.agenda = '회의 내용은 1,000자 이내로 입력해 주세요.';
  return errors;
}

export function getMeetingEditError(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 403) return '이 회의를 수정할 수 있는 권한이 없습니다.';
  if (status === 404) return '회의를 찾을 수 없습니다. 상세 페이지를 다시 확인해 주세요.';
  if (status === 409) return error?.response?.data?.data?.reason || '회의실이 이미 예약되었거나 수정할 수 없는 회의입니다. 일시와 장소를 확인해 주세요.';
  return '변경사항을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

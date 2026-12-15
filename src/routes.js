// 다른 담당 기능의 화면 경로. 해당 화면이 만들어지면 이 파일의 값만 확인해 맞춘다.
export const meetingDetailPath = (meetingId) => `/meetings/${meetingId}`
export const meetingRoomPath = (meetingId) => `/meetings/${meetingId}/room`
export const MEETING_MINUTES_ROUTE = '/meetings/:meetingId/minutes'
export const meetingMinutesPath = (meetingId) => `/meetings/${encodeURIComponent(meetingId)}/minutes`

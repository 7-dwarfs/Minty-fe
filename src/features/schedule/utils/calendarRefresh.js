let revision = 0;
const listeners = new Set();

export const getCalendarRevision = () => revision;
export function subscribeCalendarChanges(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function invalidateCalendarMeetings() {
  revision += 1;
  listeners.forEach((listener) => listener());
}

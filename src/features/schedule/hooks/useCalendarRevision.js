import { useSyncExternalStore } from 'react';
import { getCalendarRevision, subscribeCalendarChanges } from '../utils/calendarRefresh.js';

export default function useCalendarRevision() {
  return useSyncExternalStore(subscribeCalendarChanges, getCalendarRevision);
}

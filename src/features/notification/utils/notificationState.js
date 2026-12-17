function latestFirst(items) {
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.notificationId - a.notificationId);
}

// 반복 수신한 이벤트는 같은 알림을 대체한다. 이미 읽은 알림을 재전송 이벤트가 읽지 않음으로 되돌리지 않는다.
export function upsertNotification(current, incoming) {
  const previous = current.find((item) => item.notificationId === incoming.notificationId);
  const next = { ...incoming, readAt: previous?.readAt ?? incoming.readAt };
  return latestFirst([...current.filter((item) => item.notificationId !== incoming.notificationId), next]);
}

// 목록 요청 이후 실시간 수신·읽음 처리가 바꾼 항목은 이전 시점의 조회 응답으로 덮어쓰지 않는다.
export function mergeNotificationSnapshot(current, snapshot, changedIds) {
  const currentById = new Map(current.map((item) => [item.notificationId, item]));
  const merged = new Map(snapshot.map((item) => [item.notificationId,
    changedIds.has(item.notificationId) ? (currentById.get(item.notificationId) ?? item) : item]));
  for (const item of current) {
    if (changedIds.has(item.notificationId)) merged.set(item.notificationId, item);
  }
  return latestFirst([...merged.values()]);
}

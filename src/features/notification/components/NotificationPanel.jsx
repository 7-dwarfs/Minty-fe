import { useEffect, useRef } from 'react';
import Button from '@/shared/components/Button';
import NotificationDropdown from '@/shared/components/NotificationDropdown';
import styles from './NotificationPanel.module.css';

// 헤더 알림 버튼 아래에 띄우는 알림 드롭다운. 바깥을 누르거나 Esc를 누르면 닫는다.
// 공통 Header는 알림 버튼과 이 패널을 같은 감싸개(.notification) 안에 둔다(panel → .panel → .notification).
// 그래서 감싸개 안을 누른 것은 바깥으로 보지 않는다. 알림 버튼을 다시 누르면 버튼이 닫는다.
// 목록이 비었을 때 안내. 불러오는 중·불러오지 못함 문구는 Figma에 없어 정한 문구 · 확인 필요
const EMPTY_TEXT = {
  loading: { title: '알림을 불러오는 중입니다', description: undefined },
  error: { title: '알림을 불러오지 못했습니다', description: '잠시 후 알림을 다시 열어 주세요.' },
  done: { title: '새 알림이 없습니다', description: '회의 초대, 일정 변경 및 회의 시작 알림을 확인할 수 있습니다.' },
};

// status: useNotifications의 'loading' · 'error' · 'done'. 목록이 있으면 이전 목록을 그대로 보여 준다.
export default function NotificationPanel({ items, unreadCount, status = 'done', reloading = false, onRetry, onItemClick, onClose }) {
  const emptyText = EMPTY_TEXT[status] ?? EMPTY_TEXT.done;
  const panelRef = useRef(null);

  useEffect(() => {
    const container = panelRef.current?.parentElement?.parentElement ?? panelRef.current;
    function handlePointerDown(event) {
      if (container && !container.contains(event.target)) onClose();
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div ref={panelRef}>
      <NotificationDropdown
        title="회의 알림"
        items={items}
        unreadCount={unreadCount}
        onItemClick={onItemClick}
        emptyTitle={emptyText.title}
        emptyDescription={emptyText.description}
        feedback={items.length > 0 && status === 'error' ? (
          <div className={styles.feedback} aria-busy={reloading}>
            <div role="alert">
              <p className={styles.error}>최신 목록을 불러오지 못했습니다.</p>
              <p className={styles.description}>잠시 후 다시 시도해 주세요.</p>
            </div>
            <Button variant="secondary" size="sm" disabled={reloading} onClick={onRetry}>
              {reloading ? '다시 불러오는 중…' : '다시 시도'}
            </Button>
          </div>
        ) : undefined}
      />
    </div>
  );
}

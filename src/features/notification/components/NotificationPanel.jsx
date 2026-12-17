import { useEffect, useRef } from 'react';
import NotificationDropdown from '@/shared/components/NotificationDropdown';

// 헤더 알림 버튼 아래에 띄우는 알림 드롭다운. 바깥을 누르거나 Esc를 누르면 닫는다.
// 공통 Header는 알림 버튼과 이 패널을 같은 감싸개(.notification) 안에 둔다(panel → .panel → .notification).
// 그래서 감싸개 안을 누른 것은 바깥으로 보지 않는다. 알림 버튼을 다시 누르면 버튼이 닫는다.
export default function NotificationPanel({ items, unreadCount, onItemClick, onClose }) {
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
        emptyDescription="회의 초대, 일정 변경 및 회의 시작 알림을 확인할 수 있습니다."
      />
    </div>
  );
}

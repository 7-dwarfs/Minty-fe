import { useEffect, useId, useRef, useState } from 'react';
import Icon from '@/shared/components/Icon';
import styles from './RoomSelect.module.css';

// 목록 대신 보여 줄 안내. Figma에 없는 상태라 정한 문구다 · 확인 필요
function getListMessage(status, rooms) {
  if (status === 'loading') return { text: '회의실을 불러오는 중입니다.', isError: false };
  if (status === 'error') return { text: '회의실을 불러오지 못했습니다.', isError: true };
  if (rooms.length === 0) return { text: '등록된 회의실이 없습니다.', isError: false };
  if (!rooms.some((room) => room.available)) {
    return { text: '해당 시간에 예약 가능한 회의실이 없습니다.', isError: false };
  }
  return null;
}

// 회의실 선택(Figma Select / 회의실 + Dropdown / 회의실 목록). 목록의 예약 가능·사용 중 글자 색을 기본 <select>로
// 그릴 수 없어 공통 Select 대신 이 화면에서 따로 만든다(카탈로그 6절).
// 버튼을 누르면 아래에 목록이 열리고, 회의실을 누르면 고르고 닫는다. 사용 중인 회의실은 누를 수 없다.
// 항목은 버튼이라 키보드는 Tab으로 옮기고 Enter로 고른다. Esc를 누르거나 바깥을 누르면 닫는다.
// 일시를 고르기 전(status 'idle')에는 누를 수 없고, 목록을 불러오는 중·실패·회의실 없음은 목록 자리에 안내를 보여 준다.
// selectedRoom: 고른 회의실 · rooms·status: useMeetingRooms 결과
// onChange(room): 고른 회의실({ id, name, capacity, available })을 알린다 · labelledBy: 라벨 id
export default function RoomSelect({ selectedRoom, rooms, status, onChange, labelledBy }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const listId = useId();

  const isDisabled = status === 'idle';
  // 열린 채로 일시를 지우면 닫아 둔다. 다시 일시를 골랐을 때 목록이 저절로 열리지 않게 한다.
  if (isDisabled && isOpen) setIsOpen(false);
  const isListOpen = isOpen && !isDisabled;
  const listMessage = getListMessage(status, rooms);

  let triggerText = '회의실을 선택해 주세요';
  if (selectedRoom) triggerText = selectedRoom.name;
  else if (isDisabled) triggerText = '일시를 먼저 선택해 주세요';

  useEffect(() => {
    if (!isListOpen) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isListOpen]);

  function handleSelect(room) {
    onChange(room);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={containerRef} className={styles.container}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        disabled={isDisabled}
        aria-expanded={isListOpen}
        aria-controls={isListOpen ? listId : undefined}
        aria-labelledby={labelledBy}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <span className={styles.icon}>
          <Icon name="meeting_room" size={20} />
        </span>
        <span className={selectedRoom ? styles.value : styles.placeholder}>{triggerText}</span>
        <span className={styles.icon}>
          <Icon name={isListOpen ? 'expand_less' : 'expand_more'} size={20} />
        </span>
      </button>

      {isListOpen && listMessage && (
        <div id={listId} className={styles.list}>
          <p
            className={listMessage.isError ? styles.messageError : styles.message}
            role={listMessage.isError ? 'alert' : 'status'}
          >
            {listMessage.text}
          </p>
        </div>
      )}

      {isListOpen && !listMessage && (
        <ul id={listId} className={styles.list}>
          {rooms.map((room) => (
            <li key={room.id} className={styles.item}>
              <button
                type="button"
                className={styles.option}
                disabled={!room.available}
                onClick={() => handleSelect(room)}
              >
                <span className={styles.name}>{room.name}</span>
                <span className={room.available ? styles.available : styles.inUse}>
                  {room.available ? '예약 가능' : '사용 중'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

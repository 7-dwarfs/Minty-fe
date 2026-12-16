import { useEffect, useId, useRef, useState } from 'react';
import Icon from '@/shared/components/Icon';
import { getMeetingRooms } from '../api/roomApi.js';
import styles from './RoomSelect.module.css';

// 회의실 선택(Figma Select / 회의실 + Dropdown / 회의실 목록). 목록의 예약 가능·사용 중 글자 색을 기본 <select>로
// 그릴 수 없어 공통 Select 대신 이 화면에서 따로 만든다(카탈로그 6절).
// 버튼을 누르면 아래에 목록이 열리고, 회의실을 누르면 고르고 닫는다. 사용 중인 회의실은 누를 수 없다.
// 항목은 버튼이라 키보드는 Tab으로 옮기고 Enter로 고른다. Esc를 누르거나 바깥을 누르면 닫는다.
// value: 고른 회의실 id · onChange(room): 고른 회의실({ id, name, capacity, available })을 알린다 · labelledBy: 라벨 id
export default function RoomSelect({ value, onChange, labelledBy }) {
  const [rooms, setRooms] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const listId = useId();

  const selectedRoom = rooms.find((room) => room.id === value);

  useEffect(() => {
    let ignore = false;
    getMeetingRooms().then((result) => {
      if (!ignore) setRooms(result);
    });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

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
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-labelledby={labelledBy}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <span className={styles.icon}>
          <Icon name="meeting_room" size={20} />
        </span>
        <span className={selectedRoom ? styles.value : styles.placeholder}>
          {selectedRoom ? selectedRoom.name : '회의실을 선택해 주세요'}
        </span>
        <span className={styles.icon}>
          <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={20} />
        </span>
      </button>

      {isOpen && (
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

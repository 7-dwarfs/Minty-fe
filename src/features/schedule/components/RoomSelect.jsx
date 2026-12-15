import Icon from '@/shared/components/Icon';
import styles from './RoomSelect.module.css';

// 회의실 선택(Figma Select / 회의실). 목록의 예약 가능·사용 중 글자 색을 기본 <select>로 그릴 수 없어
// 공통 Select 대신 이 화면에서 따로 만든다(카탈로그 6절). 목록 열기는 다음 단계에서 붙인다.
export default function RoomSelect({ selectedRoom, labelledBy }) {
  return (
    <button type="button" className={styles.trigger} aria-haspopup="listbox" aria-labelledby={labelledBy}>
      <span className={styles.icon}>
        <Icon name="meeting_room" size={20} />
      </span>
      <span className={selectedRoom ? styles.value : styles.placeholder}>
        {selectedRoom ? selectedRoom.name : '회의실을 선택해 주세요'}
      </span>
      <span className={styles.icon}>
        <Icon name="expand_more" size={20} />
      </span>
    </button>
  );
}

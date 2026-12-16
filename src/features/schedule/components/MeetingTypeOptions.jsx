import styles from './MeetingTypeOptions.module.css';

// 회의 유형 선택(Figma Minty/Domain/Meeting Type Option). 회의 예약 화면에서만 쓴다.
const MEETING_TYPES = [
  { value: 'internal', label: '내부 회의 (회의실)' },
  { value: 'external', label: '외부 회의 (카페·스터디룸)' },
];

export default function MeetingTypeOptions({ value, onChange, labelledBy }) {
  return (
    <div className={styles.options} role="radiogroup" aria-labelledby={labelledBy}>
      {MEETING_TYPES.map((type) => {
        const selected = value === type.value;
        return (
          <button
            key={type.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={[styles.option, selected && styles.selected].filter(Boolean).join(' ')}
            onClick={() => onChange(type.value)}
          >
            {type.label}
          </button>
        );
      })}
    </div>
  );
}

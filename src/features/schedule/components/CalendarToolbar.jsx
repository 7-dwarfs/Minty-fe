import styles from './CalendarToolbar.module.css';

function NavButton({ icon, label, onClick }) {
  return (
    <span className={styles.tooltipAnchor}>
      <button type="button" className={styles.iconButton} aria-label={label} onClick={onClick}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      </button>
      <span className={styles.tooltip} role="tooltip">
        {label}
      </span>
    </span>
  );
}

export default function CalendarToolbar({ title, onToday, onPrev, onNext }) {
  return (
    <div className={styles.toolbar}>
      <button type="button" className={styles.todayButton} onClick={onToday}>
        오늘
      </button>
      <div className={styles.navGroup}>
        <NavButton icon="chevron_left" label="이전 달" onClick={onPrev} />
        <NavButton icon="chevron_right" label="다음 달" onClick={onNext} />
      </div>
      <h2 className={styles.title} aria-live="polite">
        {title}
      </h2>
    </div>
  );
}

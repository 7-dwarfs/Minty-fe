import styles from './MeetingRecordPage.module.css'

export default function RecordStatus({ title, children, onReload, isError = false }) {
  return (
    <div className={`${styles.status} ${isError ? styles.error : ''}`} role={isError ? 'alert' : 'status'}>
      <p className={styles.statusTitle}>{title}</p>
      {children && <p>{children}</p>}
      {onReload && <button type="button" className={styles.button} onClick={onReload}>다시 시도</button>}
    </div>
  )
}

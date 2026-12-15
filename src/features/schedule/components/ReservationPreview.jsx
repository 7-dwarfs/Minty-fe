import Card from '@/shared/components/Card';
import styles from './ReservationPreview.module.css';

// 실시간 미리보기 패널(Figma Panel / 실시간 미리보기). 입력값 반영은 다음 단계에서 붙인다.
// inviteeCount: 초대 알림을 받을 참여자 수(주최자 제외). 0명이면 안내 문구를 숨긴다
// compact: 모바일(767 이하)에서 카드 안쪽 여백을 16으로 줄인다
export default function ReservationPreview({ inviteeCount, compact = false }) {
  return (
    <Card padding={compact ? 'sm' : 'md'}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 className={styles.title}>실시간 미리보기</h2>
          <p className={styles.description}>작성한 내용이 바로 반영됩니다.</p>
        </div>
        <div className={styles.empty}>
          <p className={styles.emptyText}>입력하면 여기에 미리 보입니다</p>
        </div>
        {inviteeCount > 0 && (
          <p className={styles.notice}>예약하면 참여자 {inviteeCount}명에게 초대 알림이 전송됩니다.</p>
        )}
      </div>
    </Card>
  );
}

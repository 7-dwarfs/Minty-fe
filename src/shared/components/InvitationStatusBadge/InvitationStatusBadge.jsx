import styles from './InvitationStatusBadge.module.css';

// 회의 진행 상태와 별개인, 로그인한 사용자의 초대 응답 상태다.
export default function InvitationStatusBadge({ inviteStatus }) {
  return inviteStatus === 'PENDING' ? <span className={styles.badge}>수락 대기</span> : null;
}

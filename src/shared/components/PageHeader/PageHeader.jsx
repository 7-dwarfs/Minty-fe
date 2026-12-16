import IconButton from '../IconButton'
import styles from './PageHeader.module.css'

// 화면 제목 줄(DESIGN.md title-row, Page Header). 흰 바와 아래 선은 전체 폭이고, 제목은 본문 가장자리에 맞춘다.
// compact: 태블릿·모바일 변형(제목 H2, 뒤로가기 클릭 영역 48, ← 버튼은 제목 앞에 둔다)
// width: 본문 최대 너비 'md'(1024) · 'lg'(1216) · 'xl'(1392)
// badges: 제목 옆 배지 · meta: 제목 아래 보조 줄 · actions: 오른쪽 버튼(MD 40)
// inline: 홈 대시보드처럼 본문 안에 넣을 때(흰 바·아래 선·최대 너비·안쪽 여백 없음, 설명 글자 Text/Primary)
export default function PageHeader({
  title,
  description,
  onBack,
  badges,
  meta,
  actions,
  compact = false,
  width = 'lg',
  inline = false,
}) {
  return (
    <div className={[styles.bar, compact && styles.compact, inline && styles.inline].filter(Boolean).join(' ')}>
      <div className={[styles.inner, styles[width]].join(' ')}>
        <div className={styles.main}>
          <div className={styles.titleLine}>
            {onBack && (
              <span className={styles.back}>
                <IconButton
                  icon="arrow_back"
                  label="뒤로"
                  size={compact ? 'lg' : 'md'}
                  iconSize={24}
                  onClick={onBack}
                />
              </span>
            )}
            <h1 className={styles.title}>{title}</h1>
            {badges}
          </div>
          {description && <p className={styles.description}>{description}</p>}
          {meta && <div className={styles.meta}>{meta}</div>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  )
}

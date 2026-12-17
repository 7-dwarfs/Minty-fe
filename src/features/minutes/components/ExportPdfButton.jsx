import Button from '@/shared/components/Button'
import { canExportPdf } from '../services/exportPdf.js'
import { useExportPdf } from '../hooks/useExportPdf.js'
import styles from '../pages/MeetingMinutesPage.module.css'

// 제목 줄 도구 자리의 「PDF로 내보내기」(Figma 446:4033). 배포된 회의록일 때만 켜지고, 누르면 서버 PDF를 파일로 저장한다.
// 요청 중에는 꺼 두고, 실패하면 도구 줄 아래에 문구를 보인다. 다음 클릭 때 문구를 지운다.
export default function ExportPdfButton({ minutesView }) {
  const { enabled, downloading, error, exportPdf } = useExportPdf(minutesView.meeting, canExportPdf(minutesView))

  return (
    <>
      <span className={styles.exportAction}>
        <Button icon="picture_as_pdf" disabled={!enabled || downloading} onClick={exportPdf}>PDF로 내보내기</Button>
      </span>
      {error && <p className={styles.exportError} role="alert">{error}</p>}
    </>
  )
}

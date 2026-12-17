import { alreadyPublishedError, isEditConflict, isPublished } from './MinutesAutosaveController.js'
import panelErrorMessage from './panelErrorMessage.js'

// 배포 순서. 배타 작업으로 남은 수정을 저장하고, 남은 편집 마침 기록을 보내 진행 중인 기록까지 끝낸 뒤 배포를 보낸다.
// 배포 뒤에는 기록을 남길 수 없기 때문이다. 그 기록 요청이 409 MINUTES_PUBLISHED로 배포를 알렸으면 배포를 보내지 않고 잠금을 푼다.
// 배포가 확인되면(성공 응답·409·이미 앎) 배포된 문서를 한 번만 읽는다. 잠금이 풀리며 시작된 읽기가 있으면 그 읽기를 기다린다.
// 결과 status: published(배포 확인. 다시 읽기 실패는 controller.publishedLoadFailed) / stale(충돌. latest는 최신 문서) / failed(error)
export async function publishInOrder({ controller, publish, loadLatest }) {
  let stale = null
  try {
    stale = await controller.exclusive(async (baseVersion) => {
      await controller.historyPending()
      if (controller.published) return null
      try {
        controller.markPublished(await publish(baseVersion))
        return null
      } catch (error) {
        if (isPublished(error)) controller.markPublished()
        if (!isEditConflict(error)) throw error
        return loadLatest()
      }
    })
  } catch (error) {
    // 배포를 이미 알았으면 실패가 아니라 배포 확인으로 다룬다.
    if (!isPublished(error) && !controller.published) return { status: 'failed', error }
    if (!controller.published) controller.markPublished()
  }
  if (stale) return { status: 'stale', latest: stale }
  await controller.loadPublished()
  return { status: 'published' }
}

// 배타 작업 안에서 쓰기를 보낸다(의견 등록·삭제, 되돌리기). 잠금을 잡기 전이나, 잠금을 잡고 진행 중인 저장을 기다린 사이에
// 이 화면이 배포를 확인했으면 보내지 않고 409 MINUTES_PUBLISHED와 같게 던진다. 기다리는 사이 배포를 알아 남은 수정을
// 저장하지 못한 경우(MINUTES_SAVE_REQUIRED)도 배포로 알린다.
export async function exclusiveWrite(controller, write) {
  if (controller.published) throw alreadyPublishedError()
  try {
    return await controller.exclusive(async (baseVersion) => {
      if (controller.published) throw alreadyPublishedError()
      return write(baseVersion)
    })
  } catch (error) {
    if (controller.published && error?.code === 'MINUTES_SAVE_REQUIRED') throw alreadyPublishedError()
    throw error
  }
}

// 의견·히스토리 패널의 요청 하나를 실행한다. 한 번에 하나만 돌리고(pending), 실패하면 패널 오류 문구를 남긴다.
// 409 MINUTES_PUBLISHED면 저장 컨트롤러에 배포를 기록한다. 이미 기록했으면 컨트롤러가 아무것도 하지 않는다.
export async function runPanelOperation(operation, { controller, pending, isMounted, setBusy, setError, refreshComments, loadHistory }) {
  if (pending.current) return false
  pending.current = true
  setBusy(true)
  setError(null)
  try {
    await operation()
    return true
  } catch (cause) {
    if (isMounted()) setError(panelErrorMessage(cause))
    if (cause?.code === 'MINUTES_COMMENT_NOT_FOUND' || cause?.code === 'MINUTES_COMMENT_DUPLICATED') refreshComments()
    if (cause?.code === 'MINUTES_REVISION_NOT_FOUND') loadHistory()
    if (isPublished(cause)) controller.confirmPublished()
    return false
  } finally {
    pending.current = false
    if (isMounted()) setBusy(false)
  }
}

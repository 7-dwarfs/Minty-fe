// 401은 공통 인터셉터가 처리하고, 403·404는 다시 물어도 결과가 같으므로 이 화면에서 확인을 멈춘다.
const STOP_STATUS = [401, 403, 404]
const BACKOFF = [5000, 10000, 20000, 30000]

export const SYNC_INTERVAL = 5000

// 배포 중, 버전 미리보기 중, 저장 충돌, 배타 작업(의견 쓰기·되돌리기·배포·최신 내용으로 바꾸기), 패널 요청 중에는 확인하지 않는다.
export function isSyncPaused({ publishing = false, preview = false, conflict = false, locked = false, resolving = false, busy = false } = {}) {
  return Boolean(publishing || preview || conflict || locked || resolving || busy)
}

function sameMeeting(left, right) {
  return String(left) === String(right) || (Number.isFinite(Number(left)) && Number(left) === Number(right))
}

// 다른 참여자가 저장한 회의록을 주기적으로 확인한다. GET M을 하나씩 보내고, 앞 요청이 끝난 뒤에 다음 요청을 예약한다.
// 서버 version이 더 새로우면, 내 화면에 저장하지 않은 수정이 없을 때는 문서를 바로 바꾸고, 있으면 알리기만 한다. 배포됐으면 저장과 확인을 멈추고 받은 응답을 넘긴다.
export default class MinutesSyncController {
  constructor({
    meetingId, autosave, load, replace,
    onNotice = () => {}, onApplied = () => {}, onPublished = () => {},
    interval = SYNC_INTERVAL, now = () => Date.now(),
    setTimer = (callback, ms) => setTimeout(callback, ms), clearTimer = (timer) => clearTimeout(timer),
  }) {
    Object.assign(this, { meetingId, autosave, load, replace, onNotice, onApplied, onPublished, interval, now, setTimer, clearTimer })
    this.paused = true
    this.hidden = false
    this.destroyed = false
    this.disabled = false
    this.inFlight = null
    this.sequence = 0
    this.failures = 0
    this.timer = null
    this.checkedAt = now()
    this.notice = null
  }

  get running() {
    return !this.destroyed && !this.disabled && !this.paused && !this.hidden
  }

  // 멈춤이 풀리면 마지막 확인에서 주기가 지난 만큼만 기다린다. 오래 멈춰 있었으면 바로 확인한다.
  setPaused(paused) {
    if (this.paused === paused) return
    this.paused = paused
    if (paused) this.halt()
    else this.resume(Math.max(0, this.checkedAt + this.interval - this.now()))
  }

  // 탭이 숨겨지면 멈추고, 다시 보이면 바로 확인한다.
  setHidden(hidden) {
    if (this.hidden === hidden) return
    this.hidden = hidden
    if (hidden) this.halt()
    else this.resume(0)
  }

  destroy() {
    this.destroyed = true
    this.halt()
  }

  resume(delay) {
    if (this.running && !this.inFlight && this.timer === null) this.schedule(delay)
  }

  // 예약을 지우고 진행 중인 요청을 취소한다. 순서 번호를 올려 늦게 온 응답을 버린다.
  halt() {
    this.cancelTimer()
    this.inFlight?.abort()
    this.inFlight = null
    this.sequence += 1
  }

  schedule(delay) {
    this.cancelTimer()
    this.timer = this.setTimer(() => {
      this.timer = null
      this.poll()
    }, delay)
  }

  cancelTimer() {
    if (this.timer !== null) this.clearTimer(this.timer)
    this.timer = null
  }

  setNotice(version) {
    if (this.notice === version) return
    this.notice = version
    this.onNotice(version)
  }

  async poll() {
    if (!this.running || this.inFlight) return
    const { autosave } = this
    // 내 저장이나 다른 쓰기가 진행 중이면 받은 문서가 누구의 저장인지 가릴 수 없어 다음 차례로 미룬다.
    if (autosave.inFlight || autosave.isBusy()) {
      this.schedule(this.interval)
      return
    }
    const abort = new AbortController()
    const sequence = (this.sequence += 1)
    const baseline = autosave.baseline
    this.inFlight = abort
    this.checkedAt = this.now()
    let latest = null
    let failed = false
    try {
      latest = await this.load({ signal: abort.signal })
    } catch (error) {
      if (sequence !== this.sequence || abort.signal.aborted) return
      if (STOP_STATUS.includes(error?.status)) {
        this.disabled = true
        this.halt()
        return
      }
      failed = true
    } finally {
      if (this.inFlight === abort) this.inFlight = null
    }
    if (sequence !== this.sequence || !this.running) return
    // 확인 실패는 화면에 알리지 않고 간격을 늘려 다시 묻는다.
    if (failed) this.failures += 1
    else {
      this.failures = 0
      this.receive(latest, baseline)
    }
    if (this.running && this.timer === null && !this.inFlight) {
      this.schedule(this.failures > 0 ? BACKOFF[Math.min(this.failures, BACKOFF.length) - 1] : this.interval)
    }
  }

  // 받은 회의록을 지금 화면과 견줘 결과를 돌려준다. 저장 상태는 응답을 받은 이 자리에서 다시 읽고, 바꾸기까지 기다리는 일 없이 이어서 한다.
  // ignored: 다른 회의이거나 편집할 문서가 아님 / published: 배포됨(저장과 확인을 멈춤) / stale: 요청 뒤 내 저장 기준이 바뀌었거나 저장 중
  // current: 내 version 이하 / waiting: 지금은 바꿀 수 없어 다음 확인에 맡김 / notified: 저장하지 않은 수정이 있어 알림 / applied: 문서를 바꿈
  receive(latest, baseline) {
    const minutes = latest?.minutes
    const responseMeeting = latest?.meeting?.meetingId
    if (responseMeeting != null && !sameMeeting(responseMeeting, this.meetingId)) return 'ignored'
    if (!Number.isInteger(minutes?.version)) return 'ignored'
    const { autosave } = this
    // 배포는 이 응답만으로 확정된다. 저장 중이거나 저장 기준이 바뀌었어도 먼저 저장·편집 마침 기록을 멈추고 확인을 끝낸 뒤,
    // 받은 응답을 그대로 넘겨 화면이 다시 읽지 않고 배포된 문서로 바뀌게 한다.
    if (minutes.publishedAt) {
      const { version, publishedAt, publishedBy = null } = minutes
      autosave.markPublished({ version, publishedAt, publishedBy })
      this.disabled = true
      this.halt()
      this.onPublished(latest)
      return 'published'
    }
    if (autosave.baseline !== baseline || autosave.inFlight) return 'stale'
    if (minutes.version <= autosave.version) {
      this.setNotice(null)
      return 'current'
    }
    if (minutes.status !== 'COMPLETED' || !minutes.content) return 'ignored'
    if (autosave.isBusy()) return 'waiting'
    if (autosave.hasLocalChanges()) {
      this.setNotice(minutes.version)
      return 'notified'
    }
    if (autosave.savingHistory) return 'waiting'
    const result = this.replace(minutes.content, autosave.content)
    if (result?.status === 'diverged') {
      this.setNotice(minutes.version)
      return 'notified'
    }
    if (result?.status === 'invalid') return 'ignored'
    if (result?.status !== 'applied') return 'waiting'
    autosave.acceptExternal({ version: minutes.version, lastEditor: minutes.lastEditor, updatedAt: minutes.updatedAt }, result.content)
    this.setNotice(null)
    this.onApplied(latest)
    return 'applied'
  }
}

// 탭이 보이는지에 따라 멈추고 이어 간다. 반환한 함수는 수신기를 지우고 컨트롤러를 끝낸다.
export function bindMinutesSync({ controller, doc = document }) {
  const applyVisibility = () => controller.setHidden(doc.visibilityState === 'hidden')
  doc.addEventListener('visibilitychange', applyVisibility)
  applyVisibility()
  return () => {
    doc.removeEventListener('visibilitychange', applyVisibility)
    controller.destroy()
  }
}

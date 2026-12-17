import { exceedsSizeLimit } from './documentLimits.js'

export function isEditConflict(error) {
  return error?.status === 409 && (error.code === 'MINUTES_EDIT_CONFLICT' || error.code === 'CONFLICT')
}

export function isPublished(error) {
  return error?.status === 409 && error.code === 'MINUTES_PUBLISHED'
}

// 이 화면이 이미 배포를 확인해 쓰기를 보내지 않을 때 던진다. 호출한 쪽은 서버의 409 MINUTES_PUBLISHED와 같게 다룬다.
export function alreadyPublishedError() {
  return { status: 409, code: 'MINUTES_PUBLISHED' }
}

export default class MinutesAutosaveController {
  constructor({ content, version, updatedAt, save, saveEditHistory = null, loadLatest = null, pendingHistory = false, onSaved, delay = 1500, minInterval = 3000, idle = 30000, enabled = true, setTimer = (callback, ms) => setTimeout(callback, ms), clearTimer = (timer) => clearTimeout(timer), now = () => Date.now() }) {
    this.content = structuredClone(content)
    this.savedKey = JSON.stringify(content)
    this.currentKey = this.savedKey
    this.version = version
    this.save = save
    this.saveEditHistory = saveEditHistory
    this.loadLatest = loadLatest
    this.onSaved = onSaved
    this.onHistorySaved = null
    this.onPublished = null
    this.publishedWhileLocked = false
    // 이 화면에서 배포를 확인했는지, 배포된 문서를 읽는 중인 요청, 그 읽기가 실패했는지
    this.published = false
    this.publishedLoad = null
    this.publishedLoadFailed = false
    this.idle = idle
    this.idleTimer = null
    this.pendingHistory = pendingHistory
    this.finishRequested = false
    this.savingHistory = false
    this.historySave = null
    this.saveHistoryAgain = false
    this.delay = delay
    this.minInterval = minInterval
    this.lastSavedAt = null
    this.flushRequested = false
    this.now = now
    this.enabled = enabled
    // 브라우저의 setTimeout은 window가 아닌 객체의 메서드로 부르면 Illegal invocation이 나므로 함수로 감싸 둔다.
    this.setTimer = setTimer
    this.clearTimer = clearTimer
    this.listeners = new Set()
    this.active = false
    this.inFlight = false
    this.resolving = false
    this.paused = false
    this.locked = false
    this.pendingCommit = null
    this.conflict = false
    this.error = null
    this.timer = null
    // 저장 기준(version과 저장한 문서)이 바뀐 횟수. 서버 문서 확인은 요청 전후로 이 값이 다르면 그 응답을 버린다.
    this.baseline = 0
    this.snapshot = {
      status: 'saved', dirty: false, conflict: false, error: null, resolving: false, published: false, publishedLoadFailed: false,
      version, savedAt: updatedAt ? Date.parse(`${updatedAt}+09:00`) : this.now(),
    }
  }

  subscribe = (listener) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = () => this.snapshot

  publish(status) {
    this.snapshot = {
      ...this.snapshot, status,
      version: this.version,
      dirty: this.inFlight || this.locked || this.currentKey !== this.savedKey,
      conflict: this.conflict, error: this.error, resolving: this.resolving, locked: this.locked,
      published: this.published, publishedLoadFailed: this.publishedLoadFailed,
    }
    this.listeners.forEach((listener) => listener())
  }

  start() {
    this.active = true
    if (this.currentKey !== this.savedKey) this.schedule()
    this.scheduleIdle()
  }

  stop() {
    if (this.active && this.pendingHistory && !this.inFlight && this.currentKey === this.savedKey) this.sendHistory()
    this.active = false
    this.cancelTimer()
    this.cancelIdle()
  }

  cancelIdle() {
    if (this.idleTimer != null) this.clearTimer(this.idleTimer)
    this.idleTimer = null
  }

  scheduleIdle() {
    this.cancelIdle()
    if (!this.active || !this.enabled || !this.saveEditHistory || !this.pendingHistory) return
    this.idleTimer = this.setTimer(() => {
      this.idleTimer = null
      this.finishEditing()
    }, this.idle)
  }

  finishEditing() {
    if (!this.saveEditHistory) return this.flush()
    if (!this.active || !this.enabled) return
    const dirty = this.inFlight || this.currentKey !== this.savedKey
    if (!dirty && !this.pendingHistory) return
    this.finishRequested = true
    if (dirty || this.resolving || this.locked) {
      if (dirty) this.flush()
      return
    }
    return this.sendHistory()
  }

  async sendHistory() {
    this.finishRequested = false
    this.cancelIdle()
    // 배포를 확인한 뒤에는 늦게 끝난 저장이 남긴 기록도 보내지 않는다.
    if (!this.pendingHistory || !this.saveEditHistory || this.published) return
    if (this.savingHistory) {
      this.saveHistoryAgain = true
      return this.historySave
    }
    this.savingHistory = true
    this.pendingHistory = false
    this.historySave = this.recordHistory()
    return this.historySave
  }

  async recordHistory() {
    let published = false
    try {
      // 선택 호출(?.)은 받는 쪽이 없으면 인자도 계산하지 않으므로 기록 요청을 먼저 보낸다.
      const historyResult = await this.saveEditHistory()
      this.onHistorySaved?.(historyResult)
    } catch (error) {
      published = isPublished(error)
      if (published) this.confirmPublished()
      else this.pendingHistory = true
    } finally {
      this.savingHistory = false
      const again = this.saveHistoryAgain && !published
      this.saveHistoryAgain = false
      // 이어 보낸 기록까지 끝나야 이 기록 요청이 끝난 것으로 본다.
      if (again && this.active) await this.sendHistory()
    }
  }

  cancelTimer() {
    if (this.timer != null) this.clearTimer(this.timer)
    this.timer = null
  }

  schedule(delay = this.delay, immediate = false) {
    this.cancelTimer()
    if (!this.active || !this.enabled || this.paused || this.locked || this.inFlight || this.resolving || this.conflict || this.error) return
    const intervalRemaining = this.lastSavedAt == null ? 0 : this.lastSavedAt + this.minInterval - this.now()
    this.timer = this.setTimer(() => {
      this.timer = null
      this.commit()
    }, immediate ? delay : Math.max(delay, intervalRemaining))
  }

  change(content) {
    if (!this.enabled) return
    this.content = structuredClone(content)
    this.currentKey = JSON.stringify(content)
    this.cancelTimer()
    this.cancelIdle()
    this.finishRequested = false
    if (this.error?.code === 'MINUTES_CONTENT_TOO_LARGE' && !this.inFlight && !exceedsSizeLimit(content)) this.error = null
    if (this.inFlight || this.resolving) return this.publish('saving')
    if (this.conflict) return this.publish('conflict')
    if (this.currentKey === this.savedKey) {
      this.error = null
      return this.publish('saved')
    }
    this.publish(this.error ? 'error' : 'pending')
    this.schedule()
  }

  commit(whilePaused = false) {
    if (!this.active || !this.enabled || ((this.paused || this.locked) && !whilePaused) || this.inFlight || this.resolving || this.conflict || this.error) return
    if (this.currentKey === this.savedKey) return
    this.pendingCommit = this.performCommit()
    return this.pendingCommit
  }

  async performCommit() {
    this.cancelTimer()
    let content = structuredClone(this.content)
    let key = this.currentKey
    this.inFlight = true
    this.publish('saving')
    try {
      let metadata
      if (exceedsSizeLimit(content)) throw { code: 'MINUTES_CONTENT_TOO_LARGE' }
      try {
        metadata = await this.save({ baseVersion: this.version, content })
      } catch (error) {
        if (error.status !== 400 || error.code !== 'INVALID_MINUTES_CONTENT' || !this.recoverInvalidContent) throw error
        const recovered = await this.recoverInvalidContent(content)
        if (!recovered) throw error
        // 의견 목록을 읽는 사이 배포를 확인했으면 다시 저장하지 않는다.
        if (this.published) throw alreadyPublishedError()
        content = recovered
        key = JSON.stringify(content)
        metadata = await this.save({ baseVersion: this.version, content })
      }
      this.version = metadata.version
      this.savedKey = key
      this.baseline += 1
      this.pendingHistory = true
      this.lastSavedAt = this.now()
      this.snapshot = { ...this.snapshot, savedAt: this.lastSavedAt }
      if (this.active) this.onSaved?.(metadata, content)
    } catch (error) {
      this.error = error
      this.conflict = isEditConflict(error)
      if (isPublished(error)) this.confirmPublished()
    } finally {
      this.inFlight = false
      if (this.active) {
        this.publish(this.conflict ? 'conflict' : this.error ? 'error' : this.currentKey === this.savedKey ? 'saved' : 'pending')
        if (this.currentKey !== this.savedKey) this.schedule(0, this.flushRequested)
        this.flushRequested = false
        if (this.currentKey === this.savedKey && !this.error && !this.conflict) {
          if (this.finishRequested) this.sendHistory()
          else this.scheduleIdle()
        }
      }
    }
  }

  setPaused(paused) {
    this.paused = paused
    if (paused) this.cancelTimer()
    else if (this.currentKey !== this.savedKey) this.schedule()
  }

  setRecovery(handler) { this.recoverInvalidContent = handler }

  setOnSaved(handler) { this.onSaved = handler }

  setOnHistorySaved(handler) { this.onHistorySaved = handler }

  markHistorySaved() {
    this.pendingHistory = false
    this.finishRequested = false
    this.saveHistoryAgain = false
    this.cancelIdle()
  }

  setOnPublished(handler) { this.onPublished = handler }

  // 서버가 배포를 확인하면 이 화면에서는 더 저장·기록하지 않고, 스냅샷의 published로 화면을 읽기 전용으로 만든다.
  // 배포 응답이나 배포된 문서의 조회 응답이 있으면 그 버전과 배포 정보를 바로 반영한다.
  // 최신 문서는 markPublished를 부른 쪽이 화면에 넣으므로 잠금 중에 알게 된 배포는 따로 알리지 않는다.
  markPublished(metadata = null) {
    this.published = true
    this.markHistorySaved()
    this.publishedWhileLocked = false
    this.enabled = false
    this.cancelTimer()
    if (metadata) {
      this.version = metadata.version
      this.baseline += 1
      this.onSaved?.(metadata, this.content)
    }
    this.publish(this.snapshot.status)
  }

  // 쓰기 요청(저장·편집 마침 기록·의견·되돌리기)의 409 MINUTES_PUBLISHED는 그 자체로 배포의 증거다. 응답에 버전·배포 정보가 없으므로
  // 배포만 기록하고, 조회 상태는 다시 읽은 문서로 채운다. 잠긴 작업 안이면 잠금이 풀린 뒤에 읽는다. 이미 기록했으면 다시 읽지 않는다.
  confirmPublished() {
    if (this.published) return
    this.markPublished()
    if (this.locked) this.publishedWhileLocked = true
    else this.loadPublished()
  }

  // 배포된 문서를 읽어 onPublished로 넘긴다(화면은 그 문서로 다시 만든다). 실패하면 읽기 전용인 채로 publishedLoadFailed를 켠다.
  // 화면의 다시 시도도 이것을 부른다. 읽는 중에 다시 부르면 진행 중인 읽기를 돌려준다.
  loadPublished() {
    if (!this.published || !this.active || !this.loadLatest) return Promise.resolve()
    if (this.publishedLoad) return this.publishedLoad
    this.publishedLoadFailed = false
    this.publish(this.snapshot.status)
    this.publishedLoad = (async () => {
      try {
        const latest = await this.loadLatest()
        if (this.active) this.onPublished?.(latest)
      } catch {
        this.publishedLoadFailed = true
      } finally {
        this.publishedLoad = null
        if (this.active) this.publish(this.snapshot.status)
      }
    })()
    return this.publishedLoad
  }

  acceptExternal(metadata, content) {
    this.pendingHistory = false
    this.version = metadata.version
    this.content = structuredClone(content)
    this.currentKey = JSON.stringify(content)
    this.savedKey = this.currentKey
    this.baseline += 1
    this.lastSavedAt = this.now()
    this.snapshot = { ...this.snapshot, savedAt: this.lastSavedAt }
    this.onSaved?.(metadata, content)
    this.publish('saved')
  }

  // 저장 기준과 다른 내용이 있거나, 저장 요청이 진행 중이거나, 저장 오류가 남아 있으면 참이다.
  hasLocalChanges() {
    return this.inFlight || this.currentKey !== this.savedKey || this.error != null
  }

  // 화면이 저장을 멈췄거나 배타 작업·최신 내용으로 바꾸기·저장 충돌·버전 미리보기 중이면 참이다. 이때는 서버 문서를 받아들이지 않는다.
  isBusy() {
    return !this.active || !this.enabled || this.locked || this.resolving || this.conflict || this.paused
  }

  async exclusive(operation) {
    if (this.locked || this.resolving || this.conflict || this.error || !this.enabled) throw this.error ?? { code: 'MINUTES_SAVE_REQUIRED' }
    this.locked = true
    this.cancelTimer()
    this.publish(this.snapshot.status)
    try {
      await this.pendingCommit
      if (!this.active) throw { code: 'MINUTES_SAVE_REQUIRED' }
      if (!this.error && this.currentKey !== this.savedKey) await this.commit(true)
      if (this.error || this.currentKey !== this.savedKey) throw this.error ?? { code: 'MINUTES_SAVE_REQUIRED' }
      return await operation(this.version)
    } catch (error) {
      if (isEditConflict(error)) {
        this.error = error
        this.conflict = true
      }
      throw error
    } finally {
      this.locked = false
      if (this.publishedWhileLocked) {
        this.publishedWhileLocked = false
        this.loadPublished()
      }
      if (this.currentKey !== this.savedKey) this.schedule()
      if (this.active) {
        this.publish(this.conflict ? 'conflict' : this.error ? 'error' : this.currentKey === this.savedKey ? 'saved' : 'pending')
        if (this.finishRequested && this.currentKey === this.savedKey && !this.error && !this.conflict) this.sendHistory()
        else if (!this.finishRequested) this.scheduleIdle()
      }
    }
  }

  flush() {
    this.cancelTimer()
    if (this.inFlight || this.resolving) {
      this.flushRequested = true
      return
    }
    return this.commit()
  }

  retry() {
    if (this.conflict || this.resolving || this.inFlight) return
    this.error = null
    if (this.currentKey === this.savedKey) return this.publish('saved')
    return this.commit()
  }

  async resolve(loadLatest, onDiscard) {
    if (!this.active || this.locked || this.inFlight || this.resolving) return
    this.cancelTimer()
    this.resolving = true
    this.error = null
    this.publish('saving')
    let latest
    try {
      latest = await loadLatest()
    } catch (error) {
      this.error = error
      this.resolving = false
      if (this.active) this.publish(this.conflict ? 'conflict' : 'error')
      return
    }
    if (!this.active) return
    this.resolving = false
    this.version = latest.minutes?.version
    this.conflict = false
    this.content = structuredClone(latest.minutes?.content)
    this.currentKey = JSON.stringify(this.content)
    this.savedKey = this.currentKey
    this.baseline += 1
    this.publish('saved')
    onDiscard(latest)
  }

  // 기록할 수정이 있으면 보내고, 이미 보낸 기록 요청이 있으면 끝날 때까지 기다린다.
  async historyPending() {
    if (this.pendingHistory) await this.sendHistory()
    else await this.historySave
  }
}

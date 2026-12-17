import { buildPresencePayload, samePeers, sanitizePeers } from './presenceModel.js'

const STOP_STATUS = [400, 401, 403, 404, 405, 501]
const BACKOFF = [2000, 4000, 8000, 10000]

export default class PresenceController {
  constructor({
    sessionId, send, getVersion, onPeers, isExact = () => true,
    interval = 2000, debounce = 250, idle = 20000, staleAfter = 10000,
    now = () => Date.now(), setTimer = (callback, ms) => setTimeout(callback, ms), clearTimer = (timer) => clearTimeout(timer),
  }) {
    Object.assign(this, { sessionId, send, getVersion, onPeers, isExact, interval, debounce, idle, staleAfter, now, setTimer, clearTimer })
    this.block = null
    this.activeAt = 0
    this.running = false
    this.disabled = false
    this.inFlight = null
    this.sequence = 0
    this.failures = 0
    this.timer = null
    this.staleTimer = null
    this.sentWithdraw = true
    this.shown = []
  }

  setBlock(blockIndex) {
    const next = Number.isInteger(blockIndex) ? blockIndex : null
    const moved = next !== this.block
    this.block = next
    if (next !== null) this.activeAt = this.now()
    if (!this.running || !moved) return
    this.schedule(next === null ? 0 : this.debounce)
  }

  currentBlock() {
    if (this.block === null || !this.isExact() || this.now() - this.activeAt > this.idle) return null
    return this.block
  }

  refresh() {
    if (this.running) this.schedule(0)
  }

  start() {
    if (this.running || this.disabled) return
    this.running = true
    this.failures = 0
    this.schedule(0)
  }

  stop() {
    const wasRunning = this.running
    this.running = false
    this.cancelTimer()
    this.inFlight?.abort()
    this.inFlight = null
    this.sequence += 1
    this.clearStaleTimer()
    if (wasRunning && !this.disabled && !this.sentWithdraw) this.withdraw()
    this.publish([])
  }

  publish(list) {
    if (samePeers(this.shown, list)) return
    this.shown = list
    this.onPeers(list)
  }

  withdraw() {
    this.sentWithdraw = true
    const payload = buildPresencePayload({ sessionId: this.sessionId, version: this.getVersion(), blockIndex: null })
    if (!payload) return
    try {
      Promise.resolve(this.send(payload, { keepalive: true })).catch(() => {})
    } catch {
      // 철회 실패는 편집에 영향이 없다.
    }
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

  clearStaleTimer() {
    if (this.staleTimer !== null) this.clearTimer(this.staleTimer)
    this.staleTimer = null
  }

  async poll() {
    if (!this.running || this.disabled) return
    if (this.inFlight) {
      this.schedule(this.debounce)
      return
    }
    const block = this.currentBlock()
    const payload = buildPresencePayload({ sessionId: this.sessionId, version: this.getVersion(), blockIndex: block })
    if (!payload) {
      this.schedule(this.interval)
      return
    }
    const abort = new AbortController()
    const sequence = (this.sequence += 1)
    this.inFlight = abort
    if (block !== null) this.sentWithdraw = false
    try {
      const data = await this.send(payload, { signal: abort.signal })
      if (sequence !== this.sequence || !this.running) return
      this.failures = 0
      if (block === null) this.sentWithdraw = true
      this.publish(sanitizePeers(data))
      this.clearStaleTimer()
      this.staleTimer = this.setTimer(() => {
        this.staleTimer = null
        this.publish([])
      }, this.staleAfter)
    } catch (error) {
      if (sequence !== this.sequence || !this.running || abort.signal.aborted) return
      if (STOP_STATUS.includes(error?.status)) {
        this.disabled = true
        this.running = false
        this.clearStaleTimer()
        this.publish([])
        return
      }
      this.failures += 1
    } finally {
      if (this.inFlight === abort) this.inFlight = null
    }
    if (this.running && this.timer === null) this.schedule(this.failures > 0 ? BACKOFF[Math.min(this.failures, BACKOFF.length) - 1] : this.interval)
  }
}

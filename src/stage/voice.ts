import { hasMedia } from '../data/labels'
import book from '../data/voices.json'
type Take = { out: string; gain: number }
const recordings: Record<string, Take[][]> = book
type Entry = { slot: number; playing?: AudioBufferSourceNode; fade?: GainNode; start: number }

// Dialogue owns a separate bus. The 2x/4x effect clock must never alter a speaker's pitch.
export class BattleVoice {
  private buffers = new Map<string, Promise<AudioBuffer>>()
  private order = new Map<string, number>()
  private active?: Entry
  private bus: GainNode
  private volume = 0
  private nextLine = 0
  private handoff = 0

  constructor(
    private context: AudioContext,
    output: AudioNode,
    private setSpeakingLevel: (volume: number) => void,
  ) {
    this.bus = context.createGain()
    this.bus.connect(output)
  }
  level(value: number) {
    this.volume = value / 100
    this.bus.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.025)
    if (!value) this.stop()
    else if (this.active?.playing) this.setSpeakingLevel(this.volume)
  }
  private audio(key: string) {
    const existing = this.buffers.get(key)
    if (existing) return existing
    const value = fetch('./voices/' + key)
      .then((r) => {
        if (!r.ok) throw Error('无法载入语音 ' + key)
        return r.arrayBuffer()
      })
      .then((bytes) => this.context.decodeAudioData(bytes))
      .catch((error) => {
        this.buffers.delete(key)
        throw error
      })
    this.buffers.set(key, value)
    while (this.buffers.size > 26) this.buffers.delete(this.buffers.keys().next().value!)
    return value
  }
  stop(aimOnly = false) {
    if (aimOnly && this.active?.slot !== 3) return
    const { playing, fade } = this.active || {}
    this.active = undefined
    this.nextLine = 0
    if (!playing || !fade) return
    const at = this.context.currentTime
    this.handoff = at + 0.045
    this.setSpeakingLevel(0)
    fade.gain.cancelAndHoldAtTime(at)
    fade.gain.linearRampToValueAtTime(0, at + 0.045)
    playing.stop(at + 0.055)
  }
  speak(id: number, slot: number, speed = 1, preview = false) {
    const lines = recordings[id]?.[slot]?.filter((t) => hasMedia('voices/' + t.out))
    if (!this.volume || !lines?.length) return false
    const now = this.context.currentTime
    if (!preview) {
      if (slot < 2 && (this.active || now < this.nextLine)) return false
      if (slot === 2 && this.active?.slot === 2 && speed > 1 && now - this.active.start < 1.32) return false
    }
    this.stop()
    const key = id + '/' + slot
    const index = this.order.get(key) || 0
    const take = lines[index % lines.length]
    this.order.set(key, index + 1)
    const entry: Entry = { slot, start: now }
    this.active = entry
    void this.audio(take.out)
      .then((buffer) => {
        if (this.active !== entry || !this.volume) return
        const speaker = this.context.createBufferSource(),
          gain = this.context.createGain()
        entry.playing = speaker
        entry.fade = gain
        entry.start = Math.max(this.handoff, this.context.currentTime)
        speaker.buffer = buffer
        gain.gain.value = take.gain
        speaker.connect(gain).connect(this.bus)
        speaker.onended = () => {
          speaker.disconnect()
          gain.disconnect()
          if (this.active === entry) {
            this.active = undefined
            this.setSpeakingLevel(0)
            this.nextLine = this.context.currentTime + (speed === 1 ? 0.12 : 0.75)
          }
        }
        speaker.start(entry.start)
        this.setSpeakingLevel(this.volume)
      })
      .catch((error) => {
        if (this.active === entry) this.active = undefined
        console.warn(error)
      })
    return true
  }
}

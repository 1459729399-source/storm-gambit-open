import { hasMedia, hasSound } from './data/labels'
import type { Signal } from './stage/timing'
export type Options = {
  music: number
  sound: number
  rain: number
  mute: boolean
  reduce: boolean
  natural: boolean
}
export const defaults: Options = {
  music: 48,
  sound: 62,
  rain: 52,
  mute: false,
  natural: false,
  reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
}

import { levels as trims, soundtrack, type Cue } from './stage/soundtrack'
export type { Cue } from './stage/soundtrack'
type Stem = 'tide' | 'pursuit' | 'finale' | 'rain' | 'clockroom' | 'auditorium'
type Track = Cue | Stem
type Loop = {
  volume: GainNode
  at: number
  schedule?: number
  retire?: number
  sources: Set<AudioBufferSourceNode>
}
let ctx: AudioContext | undefined,
  options = defaults,
  master: DynamicsCompressorNode | undefined,
  effects: GainNode | undefined
const buffers = new Map<Track, Promise<AudioBuffer>>()
const loops = new Map<Stem, Loop>()
let fighting = false,
  waveNumber = 1

function decode(key: Track) {
  if (!hasMedia('sounds/' + key + '.mp3')) return Promise.resolve(ctx!.createBuffer(1, 1, ctx!.sampleRate))
  if (!buffers.has(key))
    buffers.set(
      key,
      fetch('./sounds/' + key + '.mp3')
        .then((r) => {
          if (!r.ok) throw new Error('无法读取声音 ' + key)
          return r.arrayBuffer()
        })
        .then((a) => ctx!.decodeAudioData(a))
        .catch((e) => {
          buffers.delete(key)
          throw e
        }),
    )
  return buffers.get(key)!
}
function next(key: Stem, bus: Loop, buf: AudioBuffer) {
  const ac = ctx
  if (!ac || loops.get(key) !== bus) return
  const start = Math.max(bus.at, ac.currentTime)
  const source = ac.createBufferSource(),
    fade = ac.createGain()
  const ramp = background(key) ? 1.6 : 0.85
  source.buffer = buf
  source.connect(fade).connect(bus.volume)
  fade.gain.setValueAtTime(0, start)
  fade.gain.linearRampToValueAtTime(1, start + ramp)
  fade.gain.setValueAtTime(1, start + buf.duration - ramp)
  fade.gain.linearRampToValueAtTime(0, start + buf.duration)
  bus.sources.add(source)
  source.onended = () => {
    bus.sources.delete(source)
    source.disconnect()
    fade.disconnect()
  }
  source.start(start)
  bus.at = start + buf.duration - ramp
  bus.schedule = window.setTimeout(
    () => next(key, bus, buf),
    Math.max(100, (bus.at - ac.currentTime - 1) * 1000),
  )
}
function background(k: Stem) {
  return k === 'rain' || k === 'auditorium' || k === 'clockroom'
}
function playStem(key: Stem) {
  if (!hasMedia('sounds/' + key + '.mp3') || loops.has(key) || !ctx || !master) return
  const volume = ctx.createGain()
  volume.gain.value = 0
  volume.connect(master)
  const bus: Loop = { volume, at: 0, sources: new Set() }
  loops.set(key, bus)
  void decode(key)
    .then((buf) => next(key, bus, buf))
    .catch((e) => {
      loops.delete(key)
      console.warn(e)
    })
}
function retire(key: Stem, bus: Loop) {
  if (loops.get(key) !== bus) return
  clearTimeout(bus.schedule)
  for (const source of bus.sources) source.stop()
  bus.volume.disconnect()
  loops.delete(key)
}
export function unlock() {
  if (!hasSound) return
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume()
    return
  }
  try {
    ctx = new AudioContext()
    master = ctx.createDynamicsCompressor()
    master.threshold.value = -8
    master.knee.value = 5
    master.ratio.value = 8
    master.attack.value = 0.002
    master.release.value = 0.13
    master.connect(ctx.destination)
    effects = ctx.createGain()
    effects.connect(master)
    for (const key of Object.keys(trims) as Cue[]) void decode(key).catch(console.warn)
    mix(options, fighting, waveNumber)
  } catch (err) {
    console.warn('无法启用音频', err)
  }
}
export function mix(cfg: Options, battle: boolean, wave = 1) {
  options = cfg
  fighting = battle
  waveNumber = wave
  if (!ctx || !effects) return
  const current = ctx.currentTime
  if (cfg.mute || !cfg.sound) stopCue()
  effects.gain.setTargetAtTime(cfg.mute ? 0 : cfg.sound / 100, current, 0.015)
  const theme: Stem = battle ? (wave % 5 === 0 ? 'finale' : 'pursuit') : 'tide'
  const weather: Stem = (['rain', 'rain', 'auditorium', 'clockroom', 'rain'] as const)[
    Math.floor((wave - 1) / 5) % 5
  ]
  if (!cfg.mute && cfg.music) playStem(theme)
  if (!cfg.mute && cfg.rain) playStem(weather)
  for (const [key, bus] of loops) {
    const gain = cfg.mute ? 0 : key === theme ? cfg.music / 100 : key === weather ? cfg.rain / 36 : 0
    bus.volume.gain.setTargetAtTime(gain, current, cfg.mute ? 0.015 : 0.24)
    if (!gain && !bus.retire) bus.retire = window.setTimeout(() => retire(key, bus), 1400)
    if (gain && bus.retire) {
      clearTimeout(bus.retire)
      bus.retire = undefined
    }
  }
}
export function cue(k: Cue, delay = 0, scale = 1) {
  if (!ctx || options.mute || !options.sound) return
  const ac = ctx
  const at = ac.currentTime + delay
  void decode(k)
    .then((buf) => {
      if (options.mute) return
      const shot = ac.createBufferSource(),
        g = ac.createGain()
      shot.buffer = buf
      g.gain.value = trims[k] * scale
      shot.connect(g).connect(effects!)
      shot.onended = () => {
        shot.disconnect()
        g.disconnect()
      }
      shot.start(Math.max(at, ac.currentTime))
    })
    .catch(console.warn)
}
type Group = {
  bus: GainNode
  voices: Set<AudioBufferSourceNode>
  end: number
}
let active: Group | undefined
export function stopCue() {
  if (!ctx || !active) return
  const { bus, voices, end } = active
  active = undefined
  const now = ctx.currentTime
  if (now >= end || !voices.size) {
    bus.disconnect()
    return
  }
  bus.gain.cancelAndHoldAtTime(now)
  bus.gain.linearRampToValueAtTime(0, now + 0.028)
  for (const voice of voices) voice.stop(now + 0.035)
}

// All hits, including late decodes, use a single Web Audio clock. Clamp
// the tail of a cue group at high speeds so the next turn is intelligible.
export function playCue(signal: Signal, merged = false) {
  stopCue()
  if (!ctx || !effects || options.mute || !options.sound) return
  const ac = ctx
  const now = ac.currentTime
  const bus = ac.createGain()
  const voices = new Set<AudioBufferSourceNode>()
  const tail = Math.min(0.42, 0.36 / signal.speed)
  const fade = now + signal.span / signal.speed
  const end = fade + tail
  const group = { bus, voices, end }
  active = group
  bus.connect(effects)
  bus.gain.setValueAtTime(1, fade)
  bus.gain.linearRampToValueAtTime(0, end)
  for (const { key, at, offset, gain, pan } of soundtrack(signal, merged)) {
    void decode(key)
      .then((buf) => {
        if (active !== group || options.mute || !options.sound) return
        const time = Math.max(ac.currentTime, now + at)
        const elapsed = offset + Math.max(0, time - (now + at))
        if (time >= end || elapsed >= buf.duration - 0.004) return
        const shot = ac.createBufferSource(),
          g = ac.createGain(),
          placement = ac.createStereoPanner()
        shot.buffer = buf
        placement.pan.value = pan
        g.gain.setValueAtTime(0, time)
        g.gain.linearRampToValueAtTime(gain * trims[key], time + 0.008)
        shot.connect(g).connect(placement).connect(bus)
        voices.add(shot)
        shot.onended = () => {
          voices.delete(shot)
          shot.disconnect()
          g.disconnect()
          placement.disconnect()
          if (!voices.size && (active !== group || ac.currentTime >= end - 0.008)) bus.disconnect()
        }
        shot.start(time, elapsed)
        shot.stop(end + 0.003)
      })
      .catch(console.warn)
  }
}

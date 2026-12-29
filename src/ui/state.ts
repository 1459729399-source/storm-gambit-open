import { createContext, useContext } from 'react'
import type { Difficulty, Ladder } from '../engine/difficulty'
import { type Game } from '../engine/model'
import type { Options, Cue } from '../audio'
import type { Panel } from './Parts'
import type { Combat } from '../engine/battle'
import type { TraitDrill } from '../engine/drill'

export type Settings = { cfg: Options; prefs: (v: Partial<Options>) => void }
export type UI = Settings & {
  s: Game
  training: boolean
  train: (preset?: number | TraitDrill) => void
  rearm: () => void
  savedToDisk: boolean
  playing: boolean
  hasSave: boolean
  saveToSlot: (slot: number, overwrite: boolean) => boolean
  loadSlot: (slot: number) => boolean
  act: (fn: (game: Game) => void, sound?: Cue) => void
  fight: (run: (c: Combat) => void) => void
  open: (p: Panel, id?: number | string, returnDetail?: number | string) => void
  panel: Panel
  detail: string | number
  close: () => void
  aim?: number
  chooseRitual: (uid?: number) => void
  confirmRitual: (index: number) => void
  auto: boolean
  setAuto: (x: boolean) => void
  speed: number
  setSpeed: (n: number) => void
  clears: Ladder
  developerRanks: boolean
  toggleDeveloperRanks: () => void
  startNew: (edict: number, difficulty: Difficulty) => void
  home: () => void
  busy: boolean
  drag?: string
}
export const GameContext = createContext<UI>(null!)
export const useMatch = () => useContext(GameContext)

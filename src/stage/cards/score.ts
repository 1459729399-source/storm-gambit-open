import type { Token } from './etchings'
import type { Cue } from '../soundtrack'
import type { Signal } from '../timing'

// Card names in DESIGN.md describe what is moving. The path, hand-drawn
// emblem, pigment and audio are chosen independently for each action.
export type Attack =
  | 'dart'
  | 'salvo'
  | 'arc'
  | 'plunge'
  | 'cut'
  | 'ray'
  | 'coil'
  | 'vine'
  | 'drain'
  | 'fog'
  | 'staff'
  | 'reticle'
export type Aid = 'wall' | 'wreath' | 'dome' | 'rising' | 'fan' | 'spring' | 'dance' | 'pledge'
export type Phrase = { form: Attack | Aid; token: Token; color: string; cue: Cue }
const card = (form: Phrase['form'], token: Token, color: string, cue: Cue): Phrase => ({
  form,
  token,
  color: '#' + color,
  cue,
})
export const score: Record<number, [Phrase, Phrase]> = {
  3035: [card('dart', 'sun', 'ffd46a', 'twang'), card('salvo', 'spark', '8de7ad', 'sweep')],
  3013: [card('arc', 'feather', 'c4d7ff', 'paper'), card('wreath', 'wing', 'bcd9ff', 'bell')],
  3033: [card('ray', 'wave', '66fbea', 'spark'), card('coil', 'chip', '46d4e7', 'ratchet')],
  3045: [card('reticle', 'mask', 'f78679', 'ratchet'), card('wall', 'mirror', 'f99685', 'parry')],
  3041: [card('dart', 'shard', 'd0bcff', 'twang'), card('staff', 'star', 'b8b0ff', 'lyre')],
  3043: [card('dart', 'slug', 'd490ea', 'flint'), card('dome', 'shard', 'f58bce', 'parry')],
  3071: [card('vine', 'star', 'c59aea', 'toxin'), card('fog', 'saturn', 'bf96eb', 'decant')],
  3010: [card('arc', 'gear', 'b5dfff', 'ratchet'), card('coil', 'disc', 'edc588', 'spark')],
  3051: [card('drain', 'fang', '9eb1ff', 'edge'), card('cut', 'lily', 'd3ddff', 'sweep')],
  3003: [card('vine', 'leaf', '73dca6', 'sweep'), card('plunge', 'thorn', 'b5e3c1', 'toxin')],
  3073: [card('cut', 'paw', 'ff915e', 'edge'), card('arc', 'flame', 'ff684c', 'flame')],
  3082: [card('arc', 'drop', 'b1e6ef', 'decant'), card('spring', 'drop', '9af1ff', 'heal')],
  3053: [card('dart', 'moth', 'ffd27a', 'flint'), card('dance', 'moth', 'ffe6a3', 'heal')],
  3065: [card('reticle', 'nib', 'f3d085', 'paper'), card('cut', 'folio', '7abfef', 'sweep')],
  3079: [card('plunge', 'balance', 'dbe4ec', 'flint'), card('dome', 'balance', 'fdf3ad', 'bell')],
  3081: [card('plunge', 'note', 'c098ef', 'lyre'), card('fan', 'moth', 'f7a7cc', 'paper')],
  3023: [card('dart', 'nib', 'f1b261', 'paper'), card('fan', 'folio', 'ffe09d', 'lyre')],
  3006: [card('reticle', 'feather', 'a4d9a0', 'ratchet'), card('salvo', 'sling', 'ffc36c', 'twang')],
  3024: [card('arc', 'sweet', 'ffa0c1', 'twang'), card('rising', 'balloon', 'ff9da8', 'decant')],
  3030: [card('plunge', 'drop', '6fddb8', 'decant'), card('spring', 'leaf', '8fdf97', 'heal')],
  3028: [card('ray', 'prism', '92dfff', 'flint'), card('wreath', 'apple', 'fff3bd', 'heal')],
  3031: [card('wall', 'prism', '8bdfff', 'parry'), card('ray', 'sun', 'ffda76', 'sweep')],
  3020: [card('salvo', 'shard', 'ff9a71', 'flint'), card('cut', 'wire', 'da5870', 'edge')],
  3036: [card('wall', 'chip', '6ae9dc', 'ratchet'), card('rising', 'bit', '65e6f0', 'spark')],
  3018: [card('fog', 'umbrella', '9cc2ad', 'toxin'), card('dart', 'rapier', 'e6c68b', 'edge')],
  3026: [card('salvo', 'slug', 'ffb466', 'ratchet'), card('pledge', 'teeth', 'ed7863', 'parry')],
  3143: [card('coil', 'spark', '57c7ff', 'spark'), card('ray', 'atom', '75f0ea', 'flint')],
  3047: [card('arc', 'flask', '7cddce', 'decant'), card('dance', 'cross', '9cffdc', 'heal')],
  3009: [card('salvo', 'vial', 'b1ea59', 'toxin'), card('spring', 'vial', '88c88d', 'decant')],
  3052: [card('wall', 'tower', 'd1b3ff', 'parry'), card('cut', 'claw', 'ffaf81', 'edge')],
  3025: [card('dart', 'disc', 'ffd86b', 'sweep'), card('staff', 'spark', 'fc758f', 'lyre')],
  3063: [card('reticle', 'knot', '93c4fe', 'flint'), card('pledge', 'paw', 'ffcf85', 'bell')],
  3037: [card('fog', 'lily', 'a899fa', 'bell'), card('wall', 'slab', 'c0cff5', 'parry')],
  3074: [card('dome', 'cap', 'bef091', 'decant'), card('plunge', 'cap', 'e1c280', 'toxin')],
  3004: [card('dart', 'bolt', 'ff8258', 'twang'), card('salvo', 'wing', 'ffba75', 'sweep')],
  3066: [card('cut', 'prism', '59ccff', 'flint'), card('dance', 'knot', '68e0f8', 'orbit')],
  3083: [card('plunge', 'flower', 'ff8790', 'sweep'), card('arc', 'gourd', 'fb9e4c', 'decant')],
  3097: [card('reticle', 'eye', 'ec6d4d', 'ratchet'), card('salvo', 'cartridge', 'ff7b45', 'flame')],
  3107: [card('coil', 'magnet', '78a8ff', 'spark'), card('dance', 'wave', '89dcfb', 'spark')],
  3088: [card('pledge', 'drop', 'db365a', 'decant'), card('cut', 'crescent', 'fa3b65', 'edge')],
  3098: [card('fog', 'moth', '95c260', 'toxin'), card('vine', 'moth', 'b482ec', 'sweep')],
  3062: [card('drain', 'watch', 'efc165', 'ratchet'), card('dart', 'callingCard', 'fcac95', 'paper')],
  3080: [card('dome', 'mirror', '81d3ce', 'flint'), card('spring', 'lily', '9fe5da', 'heal')],
  3105: [card('dart', 'mail', 'ffdc8d', 'paper'), card('cut', 'wing', '9be3ec', 'sweep')],
  3109: [card('arc', 'shell', 'f8bfa5', 'decant'), card('spring', 'shell', '58e3df', 'sweep')],
  3104: [card('fog', 'mask', 'abec68', 'toxin'), card('plunge', 'bone', 'eadbad', 'ratchet')],
  3056: [card('vine', 'antler', '8be1ad', 'sweep'), card('vine', 'thorn', '9ad35e', 'toxin')],
  3108: [card('staff', 'note', '81e4fd', 'lyre'), card('dance', 'note', 'd1baff', 'lyre')],
  3113: [card('plunge', 'cube', 'a8affd', 'ratchet'), card('ray', 'shard', '93e8f8', 'flint')],
  3125: [card('wreath', 'berry', 'fb8292', 'heal'), card('drain', 'thorn', 'f05577', 'decant')],
  3084: [card('reticle', 'bone', 'ffcf94', 'bell'), card('plunge', 'feather', 'ffce7c', 'sweep')],
  3094: [card('wall', 'flame', 'ff6534', 'flame'), card('pledge', 'gear', 'ffad4d', 'ratchet')],
  3087: [card('fan', 'note', 'ffdb8a', 'lyre'), card('rising', 'fin', '6dd4f4', 'decant')],
  3086: [card('coil', 'gear', '75bdff', 'spark'), card('plunge', 'spark', '67e8ff', 'spark')],
  3120: [card('cut', 'fang', 'ff375e', 'edge'), card('dome', 'drop', 'ff6481', 'parry')],
  3128: [card('fog', 'lantern', 'ae87fb', 'bell'), card('cut', 'balance', 'c2a6ff', 'edge')],
  3114: [card('fan', 'nib', 'f4c277', 'paper'), card('rising', 'folio', 'edc796', 'paper')],
  3048: [card('dome', 'star', 'a99ffa', 'lyre'), card('staff', 'saturn', '989bf9', 'orbit')],
  3156: [card('arc', 'coin', 'ffbc53', 'coin'), card('reticle', 'crown', 'ffd65b', 'ratchet')],
  3146: [card('fan', 'feather', 'ace4cf', 'sweep'), card('staff', 'chime', 'a8e7e5', 'lyre')],
}
export function phraseFor(s: Pick<Signal, 'hero' | 'card'>) {
  return s.card === undefined ? undefined : score[s.hero]?.[s.card]
}

// The background vignettes and these foreground finales are separately
// keyed. Reuse the brass and enamel artwork in a new motion for each ritual.
export const finales: Partial<Record<number, Phrase>> = {
  3035: card('plunge', 'bolt', 'ffba66', 'flint'),
  3013: card('fog', 'wing', 'a9ccff', 'sweep'),
  3033: card('salvo', 'bit', '5cddfa', 'thunder'),
  3045: card('pledge', 'mask', 'f4b49c', 'bell'),
  3041: card('reticle', 'prism', 'e3adff', 'flint'),
  3043: card('reticle', 'shard', 'f1acd2', 'ratchet'),
  3071: card('plunge', 'saturn', 'fbc495', 'sweep'),
  3010: card('plunge', 'gear', 'ffc65e', 'thunder'),
  3051: card('salvo', 'crescent', 'c6d7fa', 'bell'),
  3003: card('vine', 'lily', 'b1f0d3', 'bell'),
  3073: card('dart', 'flame', 'ffc375', 'flame'),
  3082: card('wreath', 'wave', 'edfaff', 'parry'),
  3053: card('salvo', 'moth', 'f7bd75', 'bell'),
  3065: card('ray', 'folio', 'f6d48e', 'paper'),
  3079: card('reticle', 'balance', 'b7c8ff', 'thunder'),
  3081: card('staff', 'flame', 'ec8fbc', 'flame'),
  3023: card('salvo', 'feather', 'ffc278', 'sweep'),
  3006: card('dart', 'sling', 'ffbc62', 'twang'),
  3024: card('dome', 'balloon', 'ffa7ca', 'parry'),
  3030: card('fog', 'leaf', '8cdab5', 'decant'),
  3028: card('ray', 'star', '72b8ff', 'flint'),
  3031: card('dome', 'prism', '7fd9fa', 'flint'),
  3020: card('reticle', 'slug', 'eac384', 'ratchet'),
  3036: card('wall', 'bit', '8fcdfa', 'spark'),
  3018: card('plunge', 'umbrella', '92c191', 'toxin'),
  3026: card('reticle', 'cartridge', 'ff9155', 'ratchet'),
  3143: card('coil', 'atom', '67d9fd', 'thunder'),
  3047: card('wreath', 'flower', '6ddcab', 'heal'),
  3009: card('arc', 'vial', 'a9eb73', 'decant'),
  3052: card('pledge', 'tower', '95d7ed', 'parry'),
  3025: card('staff', 'disc', 'cba4ff', 'lyre'),
  3063: card('dance', 'paw', 'f9d494', 'bell'),
  3037: card('rising', 'lily', 'bbadff', 'heal'),
  3074: card('fog', 'cap', '78d592', 'decant'),
  3004: card('salvo', 'bolt', 'ffc07e', 'sweep'),
  3066: card('ray', 'knot', '7bbcec', 'flint'),
  3083: card('salvo', 'flower', 'fc8069', 'flame'),
  3097: card('plunge', 'cartridge', 'ffae55', 'ratchet'),
  3107: card('coil', 'wave', '6faeff', 'thunder'),
  3088: card('drain', 'crescent', 'ed4161', 'edge'),
  3098: card('drain', 'moth', 'a6e58e', 'toxin'),
  3062: card('reticle', 'watch', 'ffd480', 'ratchet'),
  3080: card('ray', 'mirror', '7aebe0', 'flint'),
  3105: card('salvo', 'mail', 'f3ce8f', 'paper'),
  3109: card('staff', 'shell', '8bd5ff', 'decant'),
  3104: card('vine', 'mask', 'b3e969', 'toxin'),
  3056: card('plunge', 'antler', 'ade7a6', 'sweep'),
  3108: card('staff', 'wave', '8fdfcf', 'lyre'),
  3113: card('ray', 'cube', 'f1c28b', 'flint'),
  3125: card('spring', 'berry', 'fa7189', 'heal'),
  3084: card('cut', 'feather', 'eed697', 'edge'),
  3094: card('cut', 'flame', 'ff6329', 'flame'),
  3087: card('dance', 'fin', '7cfde6', 'lyre'),
}

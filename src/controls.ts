import { palettes } from './assets/palettes.ts'
import { FOLLOW_STAGE, LONG_PRESS_MS, PALETTE } from './settings.ts'

export type Cue = { id: string, color: string }
export type Light = { index: number, skip: string | null }
export type Holder = { id: string, vr: boolean, wave: boolean }

export const validColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)
export function palette(values: readonly string[]) {
  const valid = values.filter(validColor)
  return valid.length ? valid : ['#ffffff']
}
export const colors = palette(palettes[PALETTE].colors)
export const initial: Light = { index: 0, skip: null }
export const keyFor = (id: string) => 'penlight:v1:' + id

export function readLight(raw: Light | null, list = colors): Light {
  return raw && Number.isInteger(raw.index) && raw.index >= 0 && raw.index < list.length
    ? { index: raw.index, skip: typeof raw.skip === 'string' ? raw.skip : null } : initial
}
export function readCue(raw: Cue | null) {
  return FOLLOW_STAGE && raw && typeof raw.id === 'string' && raw.id.length > 0 &&
    raw.id.length <= 80 && validColor(raw.color) ? raw : null
}
export function shown(light: Light, cue: Cue | null, list = colors) {
  return cue && cue.id !== light.skip ? cue.color : list[light.index] ?? list[0]
}
export function next(light: Light, cue: Cue | null, list = colors): Light {
  return { index: (light.index + 1) % list.length, skip: cue?.id ?? null }
}
export function action(duration: number, vr: boolean) {
  return !vr && duration >= LONG_PRESS_MS ? 'wave' : 'color'
}

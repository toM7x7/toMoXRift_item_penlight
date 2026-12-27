import type { designs } from './assets/designs'
import type { palettes } from './assets/palettes'

// 改変の入口。デザインと発光色は独立して選べます。
export const DESIGN = 'star' satisfies keyof typeof designs
export const PALETTE = 'live' satisfies keyof typeof palettes
export const BPM = 132 // 1拍で上げる／次の1拍で下ろす
export const LONG_PRESS_MS = 550
export const FOLLOW_STAGE = true
export const STAGE_KEY = 'penlight:stage:v1'

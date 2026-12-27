import { BPM } from './settings.ts'

// Share the same vertical stroke between the avatar, the unsupported-rig fallback and the studio.
// Positive pitch magnitude tips the light away from the face at the bottom of the stroke.
export function swing(ms: number, strength: number) {
  if (strength === 0) return { lift: 0, reach: 0, pitch: -.32 }
  const period = 120000 / BPM
  const phase = (ms % period) / period * 2 * Math.PI
  const lift = -Math.cos(phase) * strength
  const reach = Math.sin(phase) * strength
  const pitch = -.32 - .19 * Math.cos(phase - .32) * strength
  return { lift, reach, pitch }
}
export type Gesture = ReturnType<typeof swing>

export function penPose({lift, reach, pitch}: Gesture) {
  return { y: .105 * lift, z: -.026 * reach, pitch }
}

// Wrist offset from the right shoulder, in units of shoulder-to-wrist length.
export function wristTarget({lift, reach}: Gesture) {
  return { x: .16, y: .15 + .29 * lift, z: -.74 - .055 * reach }
}


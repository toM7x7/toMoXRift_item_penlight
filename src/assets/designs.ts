import sparkle from './sparkle.svg?inline'
import orbit from './orbit.svg?inline'

export type Design = {
  label: string
  grip: string
  trim: string
  badge: 'star' | 'diamond' | 'none'
  tubePrint: string | null
  gripPrint: string | null
  // 単位は mm。グリップの中心を 0、上を +Y とする。
  tubeRadius: number
  tubeLength: number
  cap: 'dome' | 'flat'
}

export const designs = {
  star: {
    label: '星振り', grip: '#f4f1ff', trim: '#dca765',
    badge: 'star', tubePrint: sparkle, gripPrint: null,
    tubeRadius: 18, tubeLength: 190, cap: 'dome',
  },
  midnight: {
    label: 'ミッドナイト', grip: '#181931', trim: '#91afd8',
    badge: 'diamond', tubePrint: orbit, gripPrint: sparkle,
    tubeRadius: 16, tubeLength: 170, cap: 'flat',
  },
} satisfies Record<string, Design>

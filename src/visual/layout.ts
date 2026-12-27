// Model dimensions in mm, converted once to metres for the host.
export const gripBase = -66
export const neck = 62
export function layout({ tubeLength, tubeRadius, cap }: {
  tubeLength: number, tubeRadius: number, cap: 'flat' | 'dome'
}) {
  const top = neck + tubeLength + (cap === 'dome' ? tubeRadius*.32 : 1)
  const diameter = Math.max(83, 2*tubeRadius + 6) / 1000
  return {
    home: { position: {x:0,y:-gripBase/1000,z:0}, rotation: {x:0,y:0,z:0} },
    hitCenter: (top + gripBase) / 2000,
    hitSize: [diameter, (top-gripBase+6)/1000, diameter] as [number, number, number],
  }
}

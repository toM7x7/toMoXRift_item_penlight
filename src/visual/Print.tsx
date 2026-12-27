import { useEffect, useState } from 'react'
import { SRGBColorSpace, TextureLoader, type Texture } from 'three'

// Share the decoded image across placements. A failed print must not disable the light.
type Entry = { users: number, image: Promise<Texture | null> }
const cache = new Map<string, Entry>()

function acquire(source: string) {
  let entry = cache.get(source)
  if (!entry) {
    const image = new TextureLoader().loadAsync(source).then(texture => {
      texture.colorSpace = SRGBColorSpace
      return texture
    }).catch(() => {
      console.warn('[penlight] 印刷画像を読み込めないため、無地で表示します。')
      return null
    })
    entry = { users: 0, image }
    cache.set(source, entry)
  }
  entry.users++
  return entry
}

// UV center faces +Z. The seam is behind the grip. Mount with key={source}.
export function Print({ source, radius, length }: { source: string, radius: number, length: number }) {
  const [map, setMap] = useState<Texture | null>(null)
  useEffect(() => {
    const entry = acquire(source)
    let active = true
    entry.image.then(image => { if (active) setMap(image) })
    return () => {
      active = false
      if (--entry.users === 0) {
        cache.delete(source)
        entry.image.then(image => image?.dispose())
      }
    }
  }, [source])
  if (!map) return null
  return <mesh name="penlight-print" position-y={length/2} rotation-y={Math.PI} renderOrder={1}>
    <cylinderGeometry args={[radius, radius, length, 48, 1, true]} />
    <meshBasicMaterial map={map} toneMapped={false} transparent depthWrite={false} />
  </mesh>
}

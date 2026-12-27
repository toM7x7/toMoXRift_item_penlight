import { Grabbable, useItem, usePlacementState } from '@xrift/world-components'
import { Baton, defaultDesign } from './Baton'
import { colors } from './controls'
import { usePair } from './usePair'
import type { Pen } from './usePenlight'
import type { Hands } from './hands'
import { slots, type Entry } from './pair'
import { layout } from './visual/layout'

type Vec = [number, number, number]
export interface ItemProps { position?: Vec, rotation?: Vec, scale?: number }
const { home, hitCenter, hitSize } = layout(defaultDesign)

export function Item({ position, rotation, scale = 1 }: ItemProps) {
  const { id } = useItem()
  const preview = usePlacementState().mode === 'preview'
  return <group position={position} rotation={rotation} scale={scale}>
    {preview || !id
      ? <group position-y={home.position.y}><Baton color={colors[0]}/></group>
      : <Placed key={id} id={id}/>}
  </group>
}

// The optional input is injected only by the local gesture test, never by Item props.
export function Placed({ id, simulated }: { id: string, simulated?: Hands }) {
  const { root, pens, pair } = usePair(id,simulated)
  return <group ref={root}>
    {slots.map(s=>{
      const entry=pair[s]
      return entry && <Grip key={s+entry.epoch} name={'pen-'+id+(s==='b'?'-b':'')} pen={pens[s]} entry={entry}/>
    })}
  </group>
}

function Grip({name,pen,entry}:{name:string,pen:Pen,entry:Entry}) {
  const {anchor,handlers,ring,color}=pen
  const model=<group ref={pen.pen} name={name}>
    <Baton color={color}/>
    <group ref={ring} visible={false} position-y={.012}>
      <mesh rotation-x={Math.PI/2}>
        <torusGeometry args={[.047,.0025,8,40]}/>
        <meshBasicMaterial color="#75ebff" toneMapped={false}/>
      </mesh>
      <group>
        {[-.009,.009].map(y=><mesh key={y} position-y={y} rotation-x={Math.PI/2}>
          <torusGeometry args={[.044,.003,8,40]}/>
          <meshBasicMaterial color="#ffdb64" toneMapped={false}/>
        </mesh>)}
      </group>
    </group>
  </group>
  if(entry.follow){
    const {position:p,rotation:r}=entry.pose
    return <group ref={anchor} position={[p.x,p.y,p.z]} rotation={[r.x,r.y,r.z]}>{model}</group>
  }
  return <Grabbable {...handlers} transform={entry.pose}>
    <mesh visible={false} position-y={hitCenter}>
      <boxGeometry args={hitSize}/><meshBasicMaterial/>
    </mesh>
    <group ref={anchor}>{model}</group>
  </Grabbable>
}

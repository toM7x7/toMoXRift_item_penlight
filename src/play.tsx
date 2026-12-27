import { useFrame } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { useRef, useState } from 'react'
import { ItemProvider, InstanceStateContext, useInstanceState } from '@xrift/world-components'
import { DevEnvironment } from '@xrift/world-components/dev'
import { Item } from './Item'
import { keyFor, type Cue, type Holder, type Light } from './controls'
import { STAGE_KEY } from './settings'

const owner = {id:'dev-local-user', displayName:'Dev', avatarUrl:null, isLocalUser:true}
function Probe() {
  const [light] = useInstanceState<Light|null>(keyFor('test'),null)
  const [pair] = useInstanceState(keyFor('test')+':pair',null)
  const [other] = useInstanceState<Light|null>(keyFor('other'),null)
  const [holder] = useInstanceState<Holder|null>(keyFor('test')+':holder',null)
  const [,cue] = useInstanceState<Cue|null>(STAGE_KEY,null)
  const aimed=useRef(false)
  useFrame(({camera,scene})=>{
    if(!aimed.current && Math.abs(camera.position.y-1.44)<.01){camera.rotation.set(0,0,0,'YXZ');aimed.current=true}
    const pen=scene.getObjectByName('pen-test')
    const tints:string[]=[]
    pen?.traverse(o=>{if('material' in o && (o.material as any)?.uniforms?.tint)tints.push('#'+(o.material as any).uniforms.tint.value.getHexString())})
    Object.assign(window,{lab:{ pair,twin:scene.getObjectByName('pen-test-b')?.userData.color,tints,light,other,holder,cue,y:camera.position.y,mode:pen?.userData.mode,angle:pen?.rotation.x,roll:pen?.rotation.z,x:pen?.position.x,lift:pen?.position.y,color:pen?.userData.color,second:scene.getObjectByName('pen-other')?.userData.color }})
  })
  return null
}
export function Play(){
  const [states,setStates]=useState(new Map<string,unknown>())
  return <DevEnvironment spawnPosition={[0,1.6,1.25]}>
    <color attach="background" args={['#16132c']}/>
    <ambientLight intensity={1.55} />
    <directionalLight position={[2,4,3]} intensity={2} />
    <RigidBody type="fixed"><mesh position={[0,-.05,0]}><boxGeometry args={[30,.1,30]} /><meshStandardMaterial color="#4c4c77" /></mesh></RigidBody>
    <mesh position={[0,.64,0]}><boxGeometry args={[1.1,1.28,.34]}/><meshStandardMaterial color="#2c2553"/></mesh>
    <InstanceStateContext.Provider value={{states,sendState:(k,v)=>setStates(old=>new Map(old).set(k,v))}}>
    <ItemProvider id="test" placedBy={owner}><Item position={[0,1.28,0]} /></ItemProvider>
    <ItemProvider id="other" placedBy={owner}><Item position={[-.35,1.28,0]} /></ItemProvider>
    <Probe/>
    </InstanceStateContext.Provider>
  </DevEnvironment>
}

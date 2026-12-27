// Dev-only: two views of the same placement. XRift Grabbable runs in each view.
// The network, headset and the host's native grab registry are simulated.
import { useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Group, Vector3 } from 'three'
import { GrabbableProvider, UsersProvider, InstanceEventProvider, InstanceStateContext, useUsers,
  type GrabbableEntry, type GrabbableContextValue, type InstanceEventContextValue } from '@xrift/world-components'
import { Placed } from './Item'
import { newHands } from './hands'
import { keyFor } from './controls'
import type { Pose, Side, Slot } from './pair'

const held=new Map<string,{user:number,side:Side}>()
const places=new Map<string,Pose>()
const listeners=new Set<()=>void>()
const notify=()=>listeners.forEach(fn=>fn())
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
const clients=[0,1].map(i=>({
  user:{id:'user'+i,displayName:'user'+i,avatarUrl:null,isGuest:false},
  hands:newHands(),entries:new Map<string,GrabbableEntry>(),
  events:new Map<string,(data:unknown)=>void>(),view:null as Group|null
}))
for(const c of clients){
  c.hands.left.valid=c.hands.right.valid=true
  c.hands.left.position.x=-.2
  c.hands.right.position.x=.12
}
function native(user:number):GrabbableContextValue{
  const c=clients[user]
  return {
    registerGrabbable:(id,e)=>{c.entries.set(id,e)},
    unregisterGrabbable:id=>{c.entries.delete(id)},
    getGrabbedId:()=>[...held].find(([,h])=>h.user===user)?.[0]??null,
    isHeld:id=>held.has(id),isHeldByMe:id=>held.get(id)?.user===user,
    subscribeGrabbedId:subscribe,subscribeSyncedTransform:subscribe,
    getSyncedTransform:id=>places.get(id)??null
  }
}
function network(user:number):InstanceEventContextValue{
  const c=clients[user]
  return {
    subscribe:(key,cb)=>{c.events.set(key,cb);return ()=>{c.events.delete(key)}},
    emit:(key,payload)=>clients[1-user].events.get(key)?.({senderId:c.user.id,payload,timestamp:Date.now()})
  }
}
function grab(user:number,slot:Slot,side:Side){
  const c=clients[user]
  const id=[...c.entries.keys()].find(k=>k.includes(':b:')===(slot==='b'))
  if(!id || held.has(id) || [...held.values()].some(h=>h.user===user))return false
  c.hands[side].grip=true
  held.set(id,{user,side})
  notify()
  return true
}
function release(user:number){
  const c=clients[user]
  for(const [id,h] of held){
    if(h.user!==user)continue
    const hand=c.hands[h.side]
    hand.grip=false
    const {x,y,z}=hand.position
    const pose={position:{x,y,z},rotation:{x:0,y:0,z:0}}
    places.set(id,pose)
    c.entries.get(id)?.onMove(pose)
    held.delete(id)
  }
  notify()
}
function View({user}:{user:number}){
  const c=clients[user]
  const base=useUsers()
  const movement=()=>({...base.getLocalMovement(),isInVR:true})
  const [registry]=useState(()=>native(user))
  const [events]=useState(()=>network(user))
  useFrame(()=>{
    for(const [id,h] of held){
      const hand=clients[h.user].hands[h.side]
      c.entries.get(id)?.setHeldPose(hand.position,hand.q,1)
    }
  },-1)
  return <UsersProvider implementation={{localUser:c.user,remoteUsers:[clients[1-user].user],getLocalMovement:movement,getMovement:movement}}>
    <InstanceEventProvider value={events}>
      <GrabbableProvider implementation={registry}>
        <group visible={user===0} ref={g=>{c.view=g}}><Placed id="lab" simulated={c.hands}/></group>
      </GrabbableProvider>
    </InstanceEventProvider>
  </UsersProvider>
}
function Room(){
  const [states,setStates]=useState(new Map<string,unknown>())
  const ready=useRef(false)
  useFrame(()=>{
    if(!ready.current && clients.every(c=>c.entries.size))ready.current=true
    if(!ready.current)return
    Object.assign(window,{pairLab:{
      hands:clients.map(c=>c.hands),grab,release,
      use:(user:number,down:boolean)=>{
        for(const [id,h] of held){
          if(h.user!==user)continue
          const e=clients[user].entries.get(id)!
          const handler=down?e.onUseStart:e.onUseEnd
          handler?.({hand:h.side,transform:e.getTransform()})
        }
      },
      read:()=>({pair:states.get(keyFor('lab')+':pair'),views:clients.map(c=>
        ['pen-lab','pen-lab-b'].map(name=>{
          const obj=c.view?.getObjectByName(name)
          return obj?{x:obj.getWorldPosition(new Vector3()).x,color:obj.userData.color,
            hint:obj.children.find(o=>o.visible&&o.name.startsWith('hint-'))?.name}:null
        }))})
    }})
  })
  return <InstanceStateContext.Provider value={{states,sendState:(k,v)=>setStates(prev=>new Map(prev).set(k,v))}}>
    <View user={0}/><View user={1}/>
  </InstanceStateContext.Provider>
}
export function PairLab(){
  return <main style={{height:'100vh',width:'100vw',display:'block'}}><Canvas camera={{position:[-.05,.09,1.25],rotation:[0,0,0],fov:30,near:.01}}>
    <color attach="background" args={['#17132f']}/><ambientLight intensity={1.7}/>
    <directionalLight position={[2,4,3]} intensity={2}/><Room/>
  </Canvas></main>
}

import { useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ServerClockContext, useInstanceState, useUsers, type GrabUseEvent } from '@xrift/world-components'
import { Group, Quaternion, Vector3 } from 'three'
import { armDriver } from './arm'
import { STAGE_KEY } from './settings'
import { action, initial, next, readCue, readLight, shown, type Cue, type Holder, type Light } from './controls'
import { penPose, swing } from './motion'
import { grabKey, limits, type Entry, type Side } from './pair'

// One hook per permanent slot. Native grabs are controlled by XRift. A newly pulled
// grip is driven by the pair until parked, then becomes a regular Grabbable.
export function usePenlight(key:string, entry:Entry|null) {
  const users = useUsers()
  const clock = useContext(ServerClockContext)
  const [raw,setLight] = useInstanceState<Light>(key,initial)
  const [stage] = useInstanceState<Cue|null>(STAGE_KEY,null)
  const [holder,setHolder] = useInstanceState<Holder|null>(key+':holder',null)
  const cue = readCue(stage)
  const light = readLight(raw)
  const color = shown(light,cue)
  const pen = useRef<Group>(null)
  const anchor = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const local = useMemo(()=>({
    hold:null as 'mine'|'other'|null, hand:null as Side|null,
    pressed:null as number|null, vr:false, wave:true, strength:0,
    released:false, movedAt:null as number|null, command:0, trigger:false,
    lostSince:0, lastSent:-Infinity, missingSince:0,
    driver:null as ReturnType<typeof armDriver>|null, actor:'',
  }),[])
  const stop = () => {
    local.driver?.dispose()
    local.driver=null
    local.actor=''
  }
  useEffect(()=>stop,[])
  const publish = (vr:boolean) => {
    local.vr=vr
    setHolder({id:users.localUser?.id??'',vr,wave:local.wave})
  }
  const grab = ({isMine}:{isMine:boolean})=>{
    local.hold=isMine?'mine':'other'
    local.hand=null
    local.movedAt=null
    local.released=false
    local.wave=true
    if(isMine)publish(!!users.getLocalMovement()?.isInVR || local.vr)
  }
  const release = ({isMine}:{isMine:boolean})=>{
    local.released=isMine && local.movedAt!==null
    local.hold=null
    local.pressed=null
    local.command=0
    local.strength=0
    stop()
    if(isMine)setHolder(null)
  }
  const cycle=()=>setLight(prev=>next(readLight(prev),cue))
  const onUseStart = ({hand}:GrabUseEvent) => {
    if(local.hold!=='mine')return
    local.hand=hand
    local.pressed=performance.now()
  }
  const onUseEnd = ()=>{
    const start=local.pressed
    local.pressed=null
    if(start===null || local.hold!=='mine')return
    const duration=performance.now()-start
    if(duration>=limits.pairMs) local.command=duration
    else if(action(duration,local.vr)==='wave'){
      local.wave=!local.wave
      publish(false)
    } else cycle()
  }
  const place = (p:Vector3,q:Quaternion)=>{
    const g=pen.current
    if(!g?.parent)return
    g.position.copy(g.parent.worldToLocal(p))
    g.parent.getWorldQuaternion(g.quaternion).invert().multiply(q)
    g.userData.mode='arm'
    g.updateMatrixWorld(true)
  }
  const feet = useMemo(()=>new Vector3(),[])
  useFrame(({gl,scene},dt)=>{
    const g=pen.current
    if(!g || !entry){if(local.driver)stop();return}
    g.userData.color=color
    const follow=entry.follow
    const mine=follow ? follow.owner===users.localUser?.id : local.hold==='mine'
    const vr=gl.xr.isPresenting || !!users.getLocalMovement()?.isInVR
    if(!local.hold && !follow) {
      local.vr=vr
      if(local.driver)stop()
      if(g.userData.mode!=='rest'){
        g.position.setScalar(0)
        g.quaternion.identity()
        g.userData.mode='rest'
      }
      return
    }
    if(!follow && mine && vr!==local.vr)publish(vr)
    const userId = follow?.owner ?? (mine ? users.localUser?.id : holder?.id)
    const mv = mine ? users.getLocalMovement() : typeof userId==='string' && userId ? users.getMovement(userId) : undefined
    if(follow ? follow.hand!=='desktop' : mine ? vr : !holder || holder.vr || mv?.isInVR){
      if(local.driver)stop()
      g.position.setScalar(0)
      g.quaternion.identity()
      g.userData.mode='tracked'
      return
    }
    const active = follow ? holder?.wave : mine ? local.wave : holder?.wave
    local.strength += ((active?1:0)-local.strength)*(1-Math.exp(-dt*12))
    const gesture = swing(clock?.now()??Date.now(),local.strength)
    const pose = penPose(gesture)
    g.position.set(0,pose.y,pose.z)
    g.rotation.set(pose.pitch,0,0)
    g.userData.mode='pen'
    if(!mv || !userId || (!mine && userId===users.localUser?.id)){if(local.driver)stop();return}
    const side=follow?'left':'right'
    if(local.actor!==side+userId){
      stop()
      local.actor=side+userId
      local.driver=armDriver(scene,userId,mine,place,side)
    }
    local.driver?.update(feet.copy(mv.position),gesture)
  })

  return {
    color, light, setLight, cycle, holder, setHolder, local, pen, anchor, ring,
    handlers: { id: entry ? grabKey(key,entry) : key, onGrab:grab, onRelease:release,
      onMove:()=>{local.movedAt=performance.now()}, onUseStart, onUseEnd },
  }
}
export type Pen = ReturnType<typeof usePenlight>

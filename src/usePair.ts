import { useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { GrabbableContext, InstanceEventContext, useInstanceState, useUsers } from '@xrift/world-components'
import { Euler, Group, Quaternion, Vector3 } from 'three'
import { keyFor } from './controls'
import { identifyHand, newHands, poseOf, sampleHands, type Hands } from './hands'
import { combine, firstPair, Gesture, limits, opposite, other, park, slots, take, validPair, validPose,
  type Claim, type Hint, type Pair, type Pose, type Slot } from './pair'
import { usePenlight, type Pen } from './usePenlight'
import { layout } from './visual/layout'
import { defaultDesign } from './Baton'

const initialPair=firstPair(layout(defaultDesign).home)
function cue(pen:Pen,hint:Hint) {
  const ring=pen.ring.current
  if(!ring)return
  ring.visible=hint!=='off'
  ring.name='hint-'+hint
  if(!ring.visible)return
  ring.children[0].visible=hint==='near'||hint==='closing'
  ring.children[1].visible=hint==='pull'||hint==='ready'
  ring.scale.setScalar(hint==='ready'?1.25:1)
}
function parkedAt(root:Group,anchor:Group) {
  const p=root.worldToLocal(anchor.getWorldPosition(new Vector3()))
  const q=root.getWorldQuaternion(new Quaternion()).invert().multiply(anchor.getWorldQuaternion(new Quaternion()))
  return poseOf(p,q)
}
function putInHand(root:Group,g:Group,position:Vector3,q:Quaternion) {
  g.position.copy(position)
  root.worldToLocal(g.position)
  root.getWorldQuaternion(g.quaternion).invert().multiply(q)
}
type Packet = {slot:Slot,epoch:number,pose:Pose}
type Incoming = Packet & {owner:string}

export function usePair(id:string, simulated?:Hands) {
  const key=keyFor(id)
  const users=useUsers()
  const me=users.localUser?.id
  const grab=useContext(GrabbableContext)
  const events=useContext(InstanceEventContext)
  const [raw,write]=useInstanceState<Pair>(key+':pair',initialPair)
  const pair=validPair(raw)?raw:initialPair
  const root=useRef<Group>(null)
  const a=usePenlight(key,pair.a)
  const b=usePenlight(key+':b',pair.b)
  const pens={a,b}
  const state=useMemo(()=>({
    hands:newHands(), gesture:new Gesture(), focus:'', pending:0,
    point:new Vector3(),peer:new Vector3(), rot:new Quaternion(),
    incoming:{} as Partial<Record<Slot,Incoming>>,
  }),[])
  const channel=key+':pose'
  // Only hand pose samples are transient. Existence, color and final parking pose
  // use shared state, so joining late does not require the original split event.
  useEffect(()=>events?.subscribe(channel,raw=>{
    const event=raw as {senderId:string,payload:Packet}
    const packet=event?.payload
    if(!packet || !slots.includes(packet.slot) || !validPose(packet.pose))return
    state.incoming[packet.slot]={...packet,owner:event.senderId}
  }),[events,channel,state])

  useFrame(({gl,camera},dt)=>{
    const parent=root.current
    if(!parent || !me)return
    const now=performance.now()
    const hands=simulated??state.hands
    const {gesture,point,peer,rot}=state
    const claims={} as Record<Slot,Claim>
    const drops:Slot[]=[]
    const missing:Slot[]=[]
    const vr=!!simulated || gl.xr.isPresenting
    const reset=()=>{gesture.reset();state.focus='';state.pending=0}
    const commit=(next:Pair)=>{
      if(next===pair)return
      reset()
      write(next)
    }
    const parkGrip=(s:Slot)=>{
      const e=pair[s],g=pens[s].anchor.current
      if(!e?.follow || !g)return
      commit(park(pair,s,e.follow.owner,parkedAt(parent,g)))
      pens[s].setHolder(null)
    }
    for(const s of slots) {
      const pen=pens[s],entry=pair[s],l=pen.local
      cue(pen,'off')
      if(!entry){claims[s]='empty';continue}
      const gripId=pen.handlers.id
      claims[s]=entry.follow ? (entry.follow.owner===me?'mine':'other')
        : l.hold ?? (grab.isHeldByMe(gripId)?'mine':grab.isHeld?.(gripId)?'other':'free')
      if(l.released){
        if(!entry.follow && claims[s]==='free')drops.push(s)
        l.released=false
      }
    }
    if(vr && !simulated && (claims.a==='mine'||claims.b==='mine'||drops.length))sampleHands(gl,camera,hands)

    for(const s of slots){
      const pen=pens[s],g=pen.anchor.current,entry=pair[s],follow=entry?.follow,l=pen.local
      if(!entry || !g)continue
      if(!follow){
        l.lostSince=l.missingSince=0
        l.lastSent=-Infinity
        if(vr && claims[s]==='mine' && !l.hand)l.hand=identifyHand(hands,g.getWorldPosition(point))
        continue
      }
      if(follow.hand==='desktop'){
        const source=pens[other(s)]
        if(claims[s]==='mine' && (claims[other(s)]!=='mine'||vr)){parkGrip(s);return}
        const base=source.anchor.current
        if(base && claims[other(s)]!=='free'){
          base.getWorldPosition(point)
          base.getWorldQuaternion(rot)
          point.add(peer.set(-.31,0,0).applyQuaternion(rot))
          putInHand(parent,g,point,rot)
        }
        if(claims[s]==='mine' && pen.holder?.wave!==source.local.wave)
          pen.setHolder({id:me,vr:false,wave:source.local.wave})
      }else if(claims[s]==='mine'){
        const hand=hands[follow.hand]
        l.hand=follow.hand
        if(!vr || !hand.valid){
          l.lostSince ||= now
          if(!vr || now-l.lostSince>limits.lostMs)missing.push(s)
          continue
        }
        l.lostSince=0
        putInHand(parent,g,hand.position,hand.q)
        if(!hand.grip) drops.push(s)
        else if(hand.trigger && !l.trigger)pen.cycle()
        l.trigger=hand.trigger
        if(now-l.lastSent>=100){
          l.lastSent=now
          events?.emit(channel,{slot:s,epoch:entry.epoch,pose:poseOf(g.position,g.quaternion)})
        }
      }else{
        const packet=state.incoming[s]
        if(packet && packet.owner===follow.owner && packet.epoch===entry.epoch){
          const {position,rotation}=packet.pose
          const t=1-Math.exp(-dt*25)
          g.position.lerp(point.copy(position),t)
          g.quaternion.slerp(rot.setFromEuler(new Euler(rotation.x,rotation.y,rotation.z)),t)
        }
      }
      // A disconnected owner cannot send a release. Restore a pickup after a grace
      // period, never infer a drop from a single missing pose.
      if(follow.owner!==me && !users.remoteUsers.some(u=>u.id===follow.owner)){
        l.missingSince ||= now
        if(now-l.missingSince>3500){parkGrip(s);return}
      }else l.missingSince=0
    }
    if(missing.length){reset();parkGrip(missing[0]);return}

    if(drops.length){
      const released=drops[0],kept=other(released)
      // Native releases can reach React a frame later than the actual input.
      const at=pair[released]?.follow ? now : pens[released].local.movedAt??now
      const left=hands.left,right=hands.right
      if(vr && drops.length===1 && claims[kept]==='mine' && left.valid && right.valid &&
        left.grip!==right.grip && gesture.canMerge(left.position.distanceTo(right.position),at)){
        const hand=pens[released].local.hand
        if(hand && !hands[hand].grip && hands[opposite(hand)].grip) {
          commit(combine(pair,released,{...claims,[released]:'mine'}))
          pens[released].setHolder(null)
          return
        }
      }
      reset()
      // Both may be let go on the very same frame.
      let next=pair
      for(const s of drops){
        const g=pens[s].anchor.current
        if(pair[s]?.follow && g){
          next=park(next,s,me,parkedAt(parent,g))
          pens[s].setHolder(null)
        }
      }
      commit(next)
      return
    }
    const mine=slots.filter(s=>claims[s]==='mine')
    if(!mine.length){reset();return}
    const source=mine.find(s=>!pair[s]?.follow)??mine[0]
    const target=other(source),p=pens[source],t=pens[target]
    const g=p.anchor.current
    if(!g)return
    const command=p.local.command
    p.local.command=0
    const pressed=p.local.pressed===null?0:now-p.local.pressed
    const takeOther=(hand:'desktop'|'left'|'right',regrab:boolean)=>{
      if(claims[target]==='other'||(regrab&&grab.isHeld?.(t.handlers.id)))return
      if(hand==='desktop'){
        g.getWorldPosition(point)
        g.getWorldQuaternion(rot)
        point.add(peer.set(-.31,0,0).applyQuaternion(rot))
      }else{
        point.copy(hands[hand].position)
        rot.copy(hands[hand].q)
      }
      parent.worldToLocal(point)
      rot.premultiply(parent.getWorldQuaternion(new Quaternion()).invert())
      const next=take(pair,source,claims,{owner:me,hand},poseOf(point,rot),regrab)
      if(next===pair)return
      if(!regrab)t.setLight(p.light)
      t.local.hand=hand==='desktop'?null:hand
      t.local.trigger=hand!=='desktop' && hands[hand].trigger
      t.local.lastSent=-Infinity
      t.setHolder({id:me,vr:hand!=='desktop',wave:p.local.wave})
      commit(next)
    }

    // A long press must work even when the second controller isn't tracked.
    // Leave the spare within reach if we cannot attach it to a confirmed grip.
    const main=p.local.hand
    if((vr || p.local.vr) && claims[target]==='empty'){
      if(pressed>=limits.pairMs)cue(p,'ready')
      if(command){
        const side=main?opposite(main):'left'
        if(vr && main && hands[side].valid && hands[side].grip)takeOther(side,false)
        else {
          g.getWorldPosition(point)
          g.getWorldQuaternion(rot)
          point.add(peer.set(side==='left'?-.28:.28,0,0).applyQuaternion(rot))
          parent.worldToLocal(point)
          rot.premultiply(parent.getWorldQuaternion(new Quaternion()).invert())
          const pose=poseOf(point,rot)
          const next=take(pair,source,claims,{owner:me,hand:side},pose)
          if(next!==pair){t.setLight(p.light);commit(park(next,target,me,pose))}
        }
        return
      }
    }
    if(!vr){
      if(p.local.vr)return
      if(pressed>=limits.pairMs && claims[target]!=='other')
        cue(p,mine.length===2&&pressed>=limits.foldMs?'ready':'near')
      if(!command)return
      if(claims[target]==='empty')takeOther('desktop',false)
      else if(claims[target]==='free' && t.anchor.current &&
        g.getWorldPosition(point).distanceTo(t.anchor.current.getWorldPosition(peer))<.5)takeOther('desktop',true)
      else if(claims[target]==='mine' && pair[target]?.follow?.hand==='desktop'){
        if(command>=limits.foldMs){commit(combine(pair,target,claims));t.setHolder(null)}
        else parkGrip(target)
      }
      return
    }
    if(mine.length===2){
      const l=hands.left,r=hands.right
      if(!l.valid||!r.valid){reset();return}
      // Both must belong to this client. Native release events can arrive a frame
      // after a button edge, so retain the previous ready state briefly.
      if(l.grip&&r.grip)gesture.close(l.position.distanceTo(r.position),now)
      cue(a,gesture.hint);cue(b,gesture.hint)
      return
    }
    if(!main || !hands[main].valid || !hands[main].grip || claims[target]==='other'){
      reset();return
    }
    const free=opposite(main),h=hands[free]
    if(!h.valid){reset();return}
    const focus=source+main+pair.revision
    if(state.focus!==focus){reset();state.focus=focus}
    const exists=claims[target]==='free'
    const pickup=exists?t.anchor.current:g
    if(!pickup)return
    const distance=h.position.distanceTo(pickup.getWorldPosition(point))
    const result=gesture.pull(distance,h.grip,exists)
    if(result==='split'){takeOther(free,false);return}
    if(result==='regrab')state.pending=now+90
    // Prefer XRift's own second grab when the host accepts it.
    if(state.pending && !h.grip)state.pending=0
    if(state.pending && now>=state.pending){
      state.pending=0
      if(distance<.22 && !grab.isHeldByMe(t.handlers.id))takeOther(free,true)
      return
    }
    if(exists || pressed<limits.pairMs)cue(exists?t:p,gesture.hint)
  })
  return {root,pens,pair}
}

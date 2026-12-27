import { Euler, Quaternion, Vector3, type Scene, type Skeleton } from 'three'
import { selectActorRig, within } from './pose-lib/adapters/xrift.mjs'
import { prepareRig, type PreparedRig } from './pose-lib/vendor/render-pose.mjs'
import { solveArm } from './pose-lib/authoring/arm.mjs'
import { authoringRig } from './pose-lib/authoring/rig.mjs'
import { handFrame, poseFingers } from './pose-lib/authoring/hand.mjs'
import type { Side } from './pair.ts'
import { wristTarget, type Gesture } from './motion.ts'

type Place = (at: Vector3, rotation: Quaternion) => void
const up = new Vector3(0,1,0)


// Each arm restores only its own bones, even during a nested render.
function makeArm(rig:PreparedRig, skeletons:Skeleton[], side:Side) {
  const b = rig.bones, info = authoringRig(rig), palm = info.hands[side]
  const sign=side==='right'?1:-1
  const handLocal=handFrame(new Vector3(0,0,-1),new Vector3(-sign,0,0))
  const upper=b[side+'UpperArm'],lower=b[side+'LowerArm'],wristBone=b[side+'Hand']
  const bones = new Set([upper,lower,wristBone,...palm.fingers.flatMap(f=>f.bones)])
  const saved = Array.from(bones, bone=>({bone,q:new Quaternion()}))
  const toPalm = rig.restRotations.get(wristBone)!.clone().invert().multiply(rig.restBasis).multiply(palm.rest)
  let dirty = false, swivel:number|undefined
  function refresh() {
    upper.updateWorldMatrix(true,true)
    for (const s of skeletons) s.update()
  }
  return {
    root:b.hips,
    restore(){
      if(!dirty)return
      dirty=false
      for(const {bone,q} of saved) bone.quaternion.copy(q)
      refresh()
    },
    apply(gesture:Gesture, place:Place) {
      const across = b.rightUpperLeg.getWorldPosition(new Vector3()).sub(b.leftUpperLeg.getWorldPosition(new Vector3())).setY(0)
      const shoulder = upper.getWorldPosition(new Vector3())
      const elbow = lower.getWorldPosition(new Vector3())
      const length = elbow.distanceTo(shoulder)+elbow.distanceTo(wristBone.getWorldPosition(new Vector3()))
      if(!(length>.04 && length<4 && across.lengthSq()>1e-7)) throw Error('invalid arm dimensions')
      const yaw = new Quaternion().setFromAxisAngle(up,Math.atan2(-across.z,across.x))
      const wand = yaw.clone().multiply(new Quaternion().setFromEuler(new Euler(gesture.pitch,0,0)))
      const hand = wand.clone().multiply(handLocal)
      const target = wristTarget(gesture)
      const wrist = new Vector3(sign*target.x,target.y,target.z).multiplyScalar(length).applyQuaternion(yaw).add(shoulder)
      const forward = new Vector3(0,0,-1).applyQuaternion(yaw)
      for(const {bone,q} of saved)q.copy(bone.quaternion)
      dirty=true
      const m = solveArm(rig,info,side,{wrist,hand},{
        elbowHint:new Vector3(sign*.58,-.85,.08).normalize().applyQuaternion(yaw), elbowWeight:.85,
        previousSwivel:swivel, samples:14, forward, thorax:{forward,left:across.normalize().negate()},
      })
      swivel=m.swivel
      poseFingers(rig,info,side,{all:{curl:138},thumb:{curl:63},index:{curl:118}})
      refresh()
      const actual = wristBone.getWorldQuaternion(new Quaternion()).multiply(toPalm)
      const grip = palm.points.palmCenter.clone().multiplyScalar(length/info.armLength)
      grip.z += .012
      grip.applyQuaternion(actual).add(wristBone.getWorldPosition(new Vector3()))
      if(!Number.isFinite(grip.lengthSq()+actual.lengthSq()))throw Error('invalid palm')
      place(grip,actual.multiply(handLocal.clone().invert()))
    },
  }
}

type Job = {apply:()=>void, restore:()=>void}
const renderers = new WeakMap<Scene, Set<Job>>()
// One pair of hooks per scene. Nested renders (e.g. mirrors) share a pose.
function attach(scene:Scene,job:Job) {
  let jobs = renderers.get(scene)
  if(!jobs) {
    jobs = new Set<Job>()
    renderers.set(scene,jobs)
    const before = scene.onBeforeRender, after = scene.onAfterRender
    let depth = 0
    const restore = () => { for(const entry of [...jobs!].reverse())entry.restore() }
    const begin:typeof before = function(this:Scene,...args){
      depth++
      try {
        before.call(this,...args)
        if(depth===1)for(const j of jobs!) j.apply()
      } catch(e){ if(--depth===0)restore(); throw e }
    }
    const end:typeof after = function(this:Scene,...args){
      try { after.call(this,...args) } finally {
        if(--depth===0)restore()
        if(!jobs!.size && depth===0)detach()
      }
    }
    function detach(){
      if(scene.onBeforeRender===begin)scene.onBeforeRender=before
      if(scene.onAfterRender===end)scene.onAfterRender=after
      renderers.delete(scene)
    }
    scene.onBeforeRender=begin
    scene.onAfterRender=end
    cleanups.set(scene,detach)
  }
  jobs.add(job)
  return ()=>{
    job.restore()
    jobs.delete(job)
    if(!jobs.size){cleanups.get(scene)?.();cleanups.delete(scene)}
  }
}
const cleanups = new WeakMap<Scene,()=>void>()

export function armDriver(scene:Scene, id:string, mine:boolean, place:Place, side:Side = 'right') {
  let arm:ReturnType<typeof makeArm>|undefined, nextScan=0, last='', disabled=false
  let motion:Gesture|null=null
  const report = (why:string)=>{
    if(why!==last) console.info('[penlight] pen only:',why)
    last=why
  }
  const fail = (e:unknown)=>{arm?.restore();disabled=true;report(String(e))}
  const dispose=attach(scene,{
    apply(){
      if(!disabled && motion && arm){
        try { arm.apply(motion,place) } catch(e){fail(e)}
      }
    },
    restore(){arm?.restore()},
  })
  return {
    dispose,
    update(feet:Vector3, gesture:Gesture){
      motion=gesture
      if(disabled)return
      if(arm && !within(arm.root,scene))arm=undefined
      const now=performance.now()
      if(arm || now<nextScan)return
      nextScan=now+1500
      try {
        const pick=selectActorRig({scene,userId:id,isLocal:mine,feet,radius:.58,infer:true})
        if(!pick.rig){report(pick.diagnosis?.reason??pick.status);return}
        arm=makeArm(prepareRig(pick.rig),pick.relatedSkeletons,side)
      } catch(e){fail(e)}
    },
  }
}

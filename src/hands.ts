import { Euler, Matrix4, Quaternion, Vector3, type Camera, type WebGLRenderer } from 'three'
import type { Side, Pose } from './pair.ts'

export type Hand = { position:Vector3, q:Quaternion, grip:boolean, trigger:boolean, valid:boolean }
export type Hands = Record<Side,Hand>
export function newHand():Hand {
  return {position:new Vector3(),q:new Quaternion(),grip:false,trigger:false,valid:false}
}
export function newHands():Hands { return {left:newHand(),right:newHand()} }
const poseMatrix = new Matrix4(), scale = new Vector3()
const snap = new Quaternion().setFromEuler(new Euler(-Math.PI/4,0,0))

// Same palm orientation and grip hysteresis as the SDK's DevXRGrab. Only read the
// existing renderer's session. A missing pose is not a button-up event.
export function sampleHands(gl:WebGLRenderer,camera:Camera,hands:Hands) {
  hands.left.valid=hands.right.valid=false
  if(!gl.xr.isPresenting)return
  const session=gl.xr.getSession(), frame=gl.xr.getFrame(), ref=gl.xr.getReferenceSpace()
  if(!session || !frame || !ref || session.visibilityState==='hidden')return
  camera.parent?.updateWorldMatrix(true,false)
  for(const input of session.inputSources) {
    const side=input.handedness
    const squeeze=input.gamepad?.buttons[1]
    if(side==='none'||!squeeze||!input.gripSpace)continue
    let pose
    try{pose=frame.getPose(input.gripSpace,ref)}catch{continue}
    if(!pose)continue
    const h=hands[side]
    poseMatrix.fromArray(pose.transform.matrix)
    if(camera.parent)poseMatrix.premultiply(camera.parent.matrixWorld)
    poseMatrix.decompose(h.position,h.q,scale)
    h.q.multiply(snap)
    h.grip=squeeze.value>(h.grip?.3:.6)
    h.trigger=!!input.gamepad?.buttons[0]?.pressed
    h.valid=true
  }
}
export function identifyHand(hands:Hands,at:Vector3):Side|null {
  const dist=(h:Hand)=>h.valid&&h.grip?h.position.distanceTo(at):Infinity
  const l=dist(hands.left),r=dist(hands.right)
  if(Math.min(l,r)>.22 || Math.abs(l-r)<.015)return null
  return l<r?'left':'right'
}

export function poseOf(p:Vector3,q:Quaternion):Pose {
  const r=new Euler().setFromQuaternion(q)
  return {position:{x:p.x,y:p.y,z:p.z},rotation:{x:r.x,y:r.y,z:r.z}}
}

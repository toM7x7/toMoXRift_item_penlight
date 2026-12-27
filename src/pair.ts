// A placement has two permanent slots. Empty is different from parked and held.
export type Side = 'left' | 'right'
export type Slot = 'a' | 'b'
export type Pose = { position: { x:number, y:number, z:number }, rotation: { x:number, y:number, z:number } }
export type Follow = { owner: string, hand: Side | 'desktop' }
export type Entry = { epoch: number, pose: Pose, follow: Follow | null }
export type Pair = { a: Entry | null, b: Entry | null, revision: number }
export const slots = ['a','b'] as const
export const other = (s:Slot):Slot => s==='a'?'b':'a'
export const opposite = (h:Side):Side => h==='left'?'right':'left'

export const limits = { hint: .20, grab: .15, pull: .25, mergeMs: 400, lostMs: 700, pairMs: 1500, foldMs: 2600 }
export const firstPair = (pose:Pose):Pair => ({ a:{epoch:0,pose,follow:null}, b:null, revision:0 })

export function validPose(p:Pose | null | undefined):p is Pose {
  return !!p && [p.position,p.rotation].every(v=>v && [v.x,v.y,v.z].every(Number.isFinite))
}
function validEntry(e:Entry|null) {
  return e===null || (e && Number.isSafeInteger(e.epoch) && validPose(e.pose) &&
    (e.follow===null || (e.follow && typeof e.follow.owner==='string' && !!e.follow.owner &&
      ['desktop','right','left'].includes(e.follow.hand))))
}
export function validPair(p:Pair|null):p is Pair {
  return !!p && !!(p.a||p.b) && Number.isSafeInteger(p.revision) && !!validEntry(p.a) && !!validEntry(p.b)
}
export function grabKey(key:string, entry:Entry) {
  return entry.epoch===0 ? key : key+':g'+entry.epoch
}

// Re-register a parked grip under a fresh id. Old SDK release coordinates must never
// override the pose at which the newly freed hand let go.
function replace(pair:Pair, slot:Slot, entry:Entry|null):Pair {
  return {...pair,[slot]:entry,revision:pair.revision+1}
}
export type Claim = 'mine'|'other'|'free'|'empty'
export function take(pair:Pair, from:Slot, claims:Record<Slot,Claim>, follow:Follow, pose:Pose, regrab=false) {
  const target=other(from)
  if(!follow.owner || !validPose(pose) || !pair[from] || claims[from]!=='mine')return pair
  if(regrab ? (!pair[target] || pair[target]?.follow || claims[target]!=='free')
            : (pair[target] || claims[target]!=='empty'))return pair
  return replace(pair,target,{epoch:pair.revision+1,pose,follow})
}
export function park(pair:Pair, s:Slot, owner:string, pose:Pose) {
  if(pair[s]?.follow?.owner!==owner || !validPose(pose))return pair
  return replace(pair,s,{epoch:pair.revision+1,pose,follow:null})
}
export function combine(pair:Pair, released:Slot, claims:Record<Slot,Claim>) {
  if(!pair.a || !pair.b || claims.a!=='mine' || claims.b!=='mine')return pair
  return replace(pair,released,null)
}

export type Hint = 'off'|'near'|'pull'|'closing'|'ready'
export class Gesture {
  private lastGrip:boolean|null=null
  private pulling=false
  private nearSince:number|null=null
  private lastFrame=-Infinity
  hint:Hint='off'
  reset() {
    this.lastGrip=null
    this.pulling=false
    this.nearSince=null
    this.hint='off'
  }
  // A press must start in the grip zone. Entering with a closed hand cannot split.
  pull(distance:number, grip:boolean, exists:boolean) {
    const press=this.lastGrip===false && grip
    this.lastGrip=grip
    if(!grip)this.pulling=false
    if(press && distance<=limits.grab){
      if(exists)return 'regrab'
      this.pulling=true
    }
    if(this.pulling && distance>=limits.pull){
      this.reset()
      return 'split'
    }
    this.hint=this.pulling?'pull':distance<=limits.hint?'near':'off'
    return 'none'
  }
  close(distance:number, ms:number) {
    if(ms-this.lastFrame>180 || distance>limits.grab)this.nearSince=null
    this.lastFrame=ms
    if(distance>limits.grab){this.hint='off';return}
    this.nearSince??=ms
    this.hint=ms-this.nearSince>=limits.mergeMs?'ready':'closing'
  }
  canMerge(distance:number,ms:number) {
    return this.hint==='ready' && distance<=limits.grab && ms-this.lastFrame<=180
  }
}

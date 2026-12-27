import test from 'node:test'
import assert from 'node:assert/strict'
import { Gesture, firstPair, take, park, combine, grabKey, validPair, type Claim, type Slot } from '../src/pair.ts'
import { identifyHand, newHands } from '../src/hands.ts'
import { Vector3 } from 'three'

const pose={position:{x:0,y:1,z:0},rotation:{x:0,y:0,z:0}}
const first=firstPair(pose)
const claim:Record<Slot,Claim>={a:'mine',b:'empty'}
const left={owner:'me',hand:'left'} as const
const both={a:'mine',b:'mine'} as const
const dual=take(first,'a',claim,left,pose)

test('approach with closed grip never splits, grab inside and pull beyond threshold',()=>{
  const g=new Gesture()
  g.pull(.22,false,false)
  g.pull(.21,true,false)
  g.pull(.08,true,false)
  assert.equal(g.pull(.4,true,false),'none')
  g.pull(.18,false,false)
  assert.equal(g.hint,'near')
  g.pull(.14,true,false)
  assert.equal(g.hint,'pull')
  assert.equal(g.pull(.24,true,false),'none')
  assert.equal(g.pull(.26,true,false),'split')
  assert.equal(g.pull(.26,true,false),'none')
})
test('early release or tracking interruption cancels a pull',()=>{
  for(const reset of [true,false]){
    const g=new Gesture()
    g.pull(.11,false,false);g.pull(.11,true,false)
    if(reset)g.reset()
    else g.pull(.22,false,false)
    assert.equal(g.pull(.28,true,false),'none')
  }
})
test('crossing, moving away and data gaps cannot arm an accidental merge',()=>{
  const g=new Gesture()
  g.close(.1,0);g.close(.1,100)
  assert.equal(g.canMerge(.1,100),false)
  g.close(.18,175)
  g.close(.12,300);g.close(.13,700)
  assert.equal(g.canMerge(.13,701),false)
  for(const t of [800,900,1000,1100])g.close(.13,t)
  assert.equal(g.canMerge(.14,1110),true)
  assert.equal(g.canMerge(.2,1110),false)
  assert.equal(g.canMerge(.1,1450),false)
})
test('two slots only, an occupied sibling cannot be replaced or stolen',()=>{
  assert.ok(dual.b)
  assert.equal(take(dual,'a',claim,left,pose),dual)
  assert.equal(take(dual,'b',both,left,pose),dual)
  assert.equal(park(dual,'b','guest',pose),dual)
  const parked=park(dual,'b','me',pose)
  const guest={a:'mine',b:'other'} as const
  assert.equal(take(parked,'a',guest,left,pose,true),parked)
  assert.equal(combine(parked,'b',guest),parked)
  assert.equal(combine(parked,'a',guest),parked)
  assert.equal(take(parked,'a',{a:'mine',b:'free'},left,pose),parked)
})
test('both directions of merge preserve the survivor and allow a fresh split',()=>{
  const parked=park(dual,'b','me',{...pose,position:{x:3,y:4,z:5}})
  assert.equal(parked.b?.pose.position.x,3)
  assert.equal(parked.b?.follow,null)
  assert.notEqual(grabKey('b',dual.b!),grabKey('b',parked.b!))
  const regrab=take(parked,'a',{a:'mine',b:'free'},left,pose,true)
  assert.equal(regrab.b?.follow?.owner,'me')
  for(const slot of ['a','b'] as const) {
    const remaining=slot==='a'?'b':'a'
    const single=combine(regrab,slot,both)
    assert.equal(single[remaining],regrab[remaining])
    assert.equal(single[slot],null)
    const next=take(single,remaining,{...both,[slot]:'empty'},left,pose)
    assert.ok(next[slot])
    assert.ok(validPair(next))
  }
})
test('reject invalid shared data and ambiguous hands',()=>{
  assert.equal(validPair({...first,a:null}),false)
  assert.equal(validPair({...first,a:{...first.a!,pose:{...pose,position:{x:NaN,y:0,z:0}}}}),false)
  const hands=newHands()
  hands.left.valid=hands.right.valid=hands.left.grip=hands.right.grip=true
  assert.equal(identifyHand(hands,new Vector3()),null)
  hands.left.position.x=.4
  assert.equal(identifyHand(hands,new Vector3()),'right')
})

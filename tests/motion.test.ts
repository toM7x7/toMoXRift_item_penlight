import test from 'node:test'
import assert from 'node:assert/strict'
import { swing, penPose, wristTarget } from '../src/motion.ts'
import { BPM } from '../src/settings.ts'
import { palettes } from '../src/assets/palettes.ts'
import { palette, initial, next, shown, readLight } from '../src/controls.ts'
import { layout } from '../src/visual/layout.ts'

test('pen and arm rise together on the beat without sideways swing', () => {
  const beat = 60000/BPM
  const low = swing(0,1), high = swing(beat,1)
  assert.ok(penPose(high).y - penPose(low).y > .2)
  assert.ok(wristTarget(high).y > wristTarget(low).y)
  assert.ok(high.pitch > low.pitch && high.pitch < 0)
  assert.deepEqual(swing(beat*2,1),low)
  for(let i=0; i<60; i++) {
    const p = wristTarget(swing(i*beat/30,1))
    assert.equal(p.x, wristTarget(low).x)
    assert.ok(Math.hypot(p.x,p.y,p.z)<.98)
  }
})

test('model and grab volume share the same palm origin for any tube length', () => {
  for (const length of [100,190,300]) {
    const l = layout({tubeLength:length,tubeRadius:18,cap:'dome'})
    assert.equal(l.home.position.y, .066)
    assert.ok(Math.abs(l.hitCenter-l.hitSize[1]/2+.069)<1e-6)
    assert.ok(l.hitCenter+l.hitSize[1]/2 > (62+length+5.76)/1000)
  }
})

test('each palette cycles independently, supports stage overrides and stale indexes', () => {
  for(const asset of Object.values(palettes)){
    const list=palette(asset.colors)
    assert.deepEqual(list,asset.colors)
    let light=initial
    const cue={id:'next',color:'#e4e7aa'}
    for(const c of list){
      assert.equal(shown(light,null,list),c)
      assert.equal(shown(light,cue,list),cue.color)
      light=next(light,null,list)
    }
    assert.deepEqual(light,initial)
    assert.equal(readLight({index:list.length,skip:null},list),initial)
  }
})

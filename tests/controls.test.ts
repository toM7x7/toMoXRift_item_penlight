import test from 'node:test'
import assert from 'node:assert/strict'
import { action, colors, initial, keyFor, next, palette, readCue, readLight, shown } from '../src/controls.ts'
import { swing } from '../src/motion.ts'
import { LONG_PRESS_MS } from '../src/settings.ts'

test('cycle through the entire palette and wrap',()=>{
  let light=initial
  for(let i=0;i<colors.length;i++) {
    assert.equal(shown(light,null),colors[i])
    light=next(light,null)
  }
  assert.deepEqual(light,initial)
})
test('bad custom colors and incoming data cannot break the pen',()=>{
  assert.deepEqual(palette(['blue','#fff','#FA2cC0']),['#FA2cC0'])
  assert.deepEqual(palette([]),['#ffffff'])
  assert.equal(readCue({id:'a',color:'invalid'}),null)
  assert.deepEqual(readLight({index:-1,skip:null}),initial)
})
test('stage override, manual priority, new cue, restoration',()=>{
  const cue={id:'a',color:'#005aff'}
  assert.equal(shown(initial,cue),cue.color)
  const light=next(initial,cue)
  assert.equal(shown(light,cue),colors[1%colors.length])
  assert.equal(shown(light,{...cue,id:'b'}),cue.color)
  assert.equal(shown(light,null),colors[1%colors.length])
  assert.notEqual(keyFor('a'),keyFor('b'))
})
test('desktop distinguishes tap and hold, VR always uses physical tracking',()=>{
  assert.equal(action(LONG_PRESS_MS-1,false),'color')
  assert.equal(action(LONG_PRESS_MS,false),'wave')
  assert.equal(action(LONG_PRESS_MS+1,true),'color')
})
test('smooth periodic swing, no movement when stopped',()=>{
  for(const ms of [0,100,187,500,3000000]){
    assert.deepEqual(swing(ms,0),swing(0,0))
    assert.ok(Object.values(swing(ms,1)).every(v=>Math.abs(v)<=1))
  }
})


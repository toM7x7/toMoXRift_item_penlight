import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Scene,Vector3,Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { armDriver } from '../src/arm.ts'
import { swing } from '../src/motion.ts'
import { BPM } from '../src/settings.ts'
import { selectActorRig } from '../src/pose-lib/adapters/xrift.mjs'

test('unsupported avatar stays untouched and render hooks are restored',()=>{
  const scene=new Scene(),before=scene.onBeforeRender,after=scene.onAfterRender
  const driver=armDriver(scene,'me',true,()=>assert.fail('no avatar'))
  driver.update(new Vector3(),swing(0,1))
  scene.onBeforeRender()
  scene.onAfterRender()
  driver.dispose()
  assert.equal(scene.onBeforeRender,before)
  assert.equal(scene.onAfterRender,after)
})
// Read only the local rig and geometry. No images or VRM files go into the item or test outputs.
for(const side of ['left','right'] as const)for(const name of ['toMo001.vrm','female004_20250310221401.vrm']){
  const file=new URL('../../../lab/xrift-avatar-pose-control/vrm/'+name,import.meta.url)
  test(side+' arm waves, hand stays near grip, bones restored: '+name,{skip:!existsSync(file)},async()=>{
    const buf=readFileSync(file)
    const end=20+buf.readUInt32LE(12)
    const gltf=JSON.parse(buf.toString('utf8',20,end))
    for(const key of ['images','textures','extensions','extensionsUsed','extensionsRequired','materials'])delete gltf[key]
    for(const mesh of gltf.meshes)for(const p of mesh.primitives)delete p.material
    gltf.buffers[0].uri='data:application/octet-stream;base64,'+buf.subarray(end+8).toString('base64')
    if(!globalThis.ProgressEvent)globalThis.ProgressEvent=class extends Event{}
    const model=await new GLTFLoader().parseAsync(JSON.stringify(gltf),'')
    const scene=new Scene()
    scene.add(model.scene)
    scene.updateMatrixWorld(true)
    const {rig,diagnosis}=selectActorRig({scene,userId:'me',isLocal:true,feet:new Vector3(),radius:.58})
    assert.ok(rig,diagnosis?.reason)
    const before=rig.skeleton.bones.map(b=>b.quaternion.clone())
    const points:Vector3[]=[]
    const driver=armDriver(scene,'me',true,(p:Vector3,q:Quaternion)=>{
      points.push(p.clone())
      assert.ok(Math.abs(q.length()-1)<.001)
    },side)
    for(const t of [0,30000/BPM,60000/BPM,90000/BPM]){
      driver.update(new Vector3(),swing(t,1))
      scene.onBeforeRender()
      const p=points.at(-1)
      assert.ok(p)
      assert.ok(p.distanceTo(rig.bones[side+'Hand'].getWorldPosition(new Vector3()))<.14)
      scene.onAfterRender()
      assert.ok(rig.skeleton.bones.every((b,i)=>b.quaternion.equals(before[i])))
    }
    assert.equal(points.length,4)
    const height=points[2].y-points[0].y
    assert.ok(height>.08)
    assert.ok(Math.abs(points[2].x-points[0].x)<height*.3)
    driver.dispose()
  })
}

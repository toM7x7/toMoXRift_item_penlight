import { createRoot } from 'react-dom/client'
import { useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { Baton } from './Baton'
import { designs, type Design } from './assets/designs'
import { palettes } from './assets/palettes'
import { action, initial, next, palette, shown, type Cue } from './controls'
import { swing, penPose } from './motion'
import { DESIGN, PALETTE } from './settings'
import './preview.css'

const params = new URLSearchParams(location.search)

function Wave({ color, moving, design }: {color:string, moving:boolean, design:Design}) {
  const ref = useRef<Group>(null)
  useFrame(({clock}) => {
    const pose = penPose(swing(clock.elapsedTime*1000, moving ? 1 : 0))
    const group = ref.current!
    // Face the printed side toward the viewer. Positive rotation brings the tip toward us.
    group.rotation.x = -pose.pitch
    group.position.set(0, -.082 + pose.y, -pose.z)
  })
  return <group ref={ref}><Baton color={color} design={design}/></group>
}

function Studio({card}:{card:boolean}) {
  const [designId,setDesign] = useState<keyof typeof designs>(DESIGN)
  const [paletteId,setPalette] = useState<keyof typeof palettes>(PALETTE)
  const [light,setLight] = useState(initial)
  const [cue,setCue] = useState<Cue|null>(null)
  const [moving,setMoving] = useState(true)
  const [print,setPrint] = useState<string|null>(null)
  const start = useRef(0)
  const design = designs[designId]
  const list = palette(palettes[paletteId].colors)
  const color = shown(light,cue,list)
  const send = () => setLight(next(light,cue,list))
  const colors = [list[Math.floor(list.length*.6)],list[0],list[Math.floor(list.length*.8)]]
  return <main className={card?'card':''}>
    <section className="stage" style={{'--tint':color} as React.CSSProperties}>
      <Canvas camera={{ fov:30, near:.01, position:[0,0,card ? .85 : 1.19] }} gl={{antialias:true,alpha:true}}>
        <hemisphereLight args={['#ffffff','#c3baff',1.42]} />
        <directionalLight position={[3,4,5]} intensity={2.8} />
        <directionalLight position={[-4,1,2]} color="#96caff" intensity={1.4} />
        {card ? [-1,0,1].map(i => <group key={i} position={[i*.064,-.105-Math.abs(i)*.04,-Math.abs(i)*.035]} rotation={[0,0,-i*.39]}>
          <Baton color={colors[i+1]} design={design}/>
        </group>) : <Wave moving={moving} color={color} design={print?{...design,tubePrint:print}:design}/>}
      </Canvas>
      {!card && <output>{color.toUpperCase()}　{cue && light.skip!==cue.id?'ステージ連動中':'手動色'}</output>}
    </section>
    {!card && <aside>
      <small>XRIFT　 /　 PENLIGHT</small>
      <h1>ペンライトの試着室</h1>
      <h2>デザイン</h2>
      <div className="row">{Object.entries(designs).map(([id,d])=>
        <button key={id} aria-pressed={designId===id} onClick={()=>setDesign(id as keyof typeof designs)}>{d.label}</button>)}</div>
      <h2>発光色</h2>
      <div className="row">{Object.entries(palettes).map(([id,p])=>
        <button key={id} aria-pressed={paletteId===id} onClick={()=>{
          setPalette(id as keyof typeof palettes)
          setLight({index:0,skip:cue?.id??null})
        }}>{p.label}</button>)}</div>
      <div className="dots">{list.map((c,i) => <button key={i} className="dot" aria-label={c} aria-pressed={color===c && light.index===i}
        style={{background:c}} onClick={()=>setLight({index:i,skip:cue?.id??null})} />)}</div>
      <div className="row">
        <button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start.current=performance.now()}}
          onPointerUp={()=>action(performance.now()-start.current,false)==='color'?send():setMoving(!moving)}
          onClick={e=>{if(!e.detail)send()}}>次の色</button>
        <button onClick={()=>setMoving(!moving)}>自動振り {moving?'ON':'OFF'}</button>
        <button onClick={()=>setCue(cue?null:{id:String(Date.now()),color:'#3dffae'})}>ステージ {cue?'解除':'連動テスト'}</button>
      </div>
      <h2>筒の印刷を試す</h2>
      <div className="row">
        <label>画像を選ぶ<input type="file" accept="image/png,image/webp,image/jpeg" onChange={e=>{
          const file=e.target.files?.[0]
          if(!file)return
          const reader=new FileReader()
          reader.onload=()=>setPrint(String(reader.result))
          reader.readAsDataURL(file)
          e.target.value=''
        }}/></label>
        {print && <button onClick={()=>setPrint(null)}>元に戻す</button>}
      </div>
      <p>透過 PNG 推奨。画像はこの画面内だけで使います。<br/>試着内容は配信中のアイテムに反映されません。</p>
      {import.meta.env.DEV && <a href="?play">XRift 操作確認 ↗</a>}
    </aside>}
  </main>
}

const root = createRoot(document.querySelector('#root')!)
if(import.meta.env.DEV && params.has('pairlab')) import('./PairLab').then(({PairLab})=>root.render(<PairLab/>))
else if(import.meta.env.DEV && params.has('play')) import('./play').then(({Play})=>root.render(<Play/>))
else root.render(<Studio card={params.has('card')} />)

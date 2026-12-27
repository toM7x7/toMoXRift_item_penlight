import { Shape, Vector2 } from 'three'
import { type Design, designs } from './assets/designs'
import { DESIGN } from './settings'
import { Print } from './visual/Print'
import { Tube } from './visual/Tube'
import { gripBase, neck } from './visual/layout'

export const defaultDesign: Design = designs[DESIGN]

const profile = [
  [0,gripBase],[13,gripBase],[15,-65],[16,-63],[16,-57],[15,-56],
  [14,-53],[13,13],[14,38],[16,45],[20,50],[21,53],[21,60],[18,63],[0,63],
].map(([x,y]) => new Vector2(x,y))

function emblem(diamond: boolean) {
  const path = new Shape()
  for (let i=0; i<8; i++) {
    const a = Math.PI*i/4, r = i%2 ? (diamond ? 5.66 : 2.8) : 8
    const x = Math.sin(a)*r, y = Math.cos(a)*r*1.25
    if (!i) path.moveTo(x,y)
    else path.lineTo(x,y)
  }
  path.closePath()
  return path
}
const shapes = { star: emblem(false), diamond: emblem(true) }

type Parts = { color: string, design: Design }
function Grip({ color, design }: Parts) {
  const { grip, trim, badge, gripPrint } = design
  return <>
    <mesh><latheGeometry args={[profile,40]} /><meshStandardMaterial color={grip} roughness={.35}/></mesh>
    {gripPrint && <group position-y={-52}>
      <Print key={gripPrint} source={gripPrint} radius={14.15} length={60}/>
    </group>}
    {[[16,-59,3],[16,44,3],[21.5,57,8]].map(([r,y,h]) =>
      <mesh key={y} position-y={y}>
        <cylinderGeometry args={[r,r,h,40]} />
        <meshStandardMaterial color={trim} metalness={.36} roughness={.26}/>
      </mesh>)}
    <mesh position-y={50}><cylinderGeometry args={[21,20,4,40]} /><meshBasicMaterial color={color}/></mesh>
    {badge !== 'none' && <mesh position={[0,22,13]} rotation-x={Math.PI/2}>
      <cylinderGeometry args={[10.4,11,4,32]} /><meshStandardMaterial color={trim}/>
      <mesh position-y={2}><cylinderGeometry args={[9.1,9.1,1.5,32]}/><meshBasicMaterial color="#211c40"/></mesh>
      <mesh position-y={3} rotation-x={-Math.PI/2} scale={.8}>
        <shapeGeometry args={[shapes[badge]]} /><meshBasicMaterial color={color}/>
      </mesh>
    </mesh>}
  </>
}

function LightStick({ color, design }: Parts) {
  const { tubeLength: length, tubeRadius: radius, cap, tubePrint, trim } = design
  return <group position-y={neck}>
    <Tube color={color} length={length} radius={radius}/>
    <Tube color={color} length={length} radius={radius} halo/>
    {tubePrint && <Print key={tubePrint} source={tubePrint} radius={radius+.1} length={length}/>}
    <mesh position-y={length-1}>
      <cylinderGeometry args={[radius+.4,radius+.4,2,40]}/>
      <meshStandardMaterial color={trim} metalness={.36} roughness={.26}/>
    </mesh>
    <mesh position-y={length} scale-y={cap==='dome' ? .32 : 1}>
      {cap==='dome'
        ? <sphereGeometry args={[radius,32,12,0,Math.PI*2,0,Math.PI/2]}/>
        : <cylinderGeometry args={[radius,radius,2,40]}/>}
      <meshBasicMaterial color={color}/>
    </mesh>
  </group>
}

// A design is pure presentation. Never read the user, stage or clock in a mesh.
export function Baton({color, design = defaultDesign}: { color:string, design?:Design }) {
  return <group scale={.001}>
    <Grip design={design} color={color}/>
    <LightStick design={design} color={color}/>
  </group>
}

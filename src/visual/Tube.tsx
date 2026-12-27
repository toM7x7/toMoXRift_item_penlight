import { useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, type ShaderMaterial } from 'three'
// View-dependent diffusion keeps the edge saturated without requiring bloom in the host.
const vertex = `
varying vec3 N, V;
varying vec2 coord;
void main(){
  vec4 p = modelViewMatrix * vec4(position,1.);
  N = normalMatrix * normal;
  V = -p.xyz;
  coord = uv;
  gl_Position = projectionMatrix * p;
}`
const fragment = `
varying vec3 N, V;
varying vec2 coord;
uniform vec3 tint;
uniform bool halo;
void main(){
  float nx = abs(dot(normalize(N),normalize(V)));
  float d = sqrt(max(0.,1.-nx*nx));
  float y = coord.y;
  if(halo){
    float edge = smoothstep(0.,.11,y)*smoothstep(0.,.11,1.-y);
    gl_FragColor = vec4(tint, .44*pow(1.-smoothstep(.14,1.,d),2.)*edge);
  } else {
    float middle = smoothstep(.0,.19,y)*smoothstep(0.,.12,1.-y);
    float gleam = .25*exp(-pow(abs(d-.84)*36.,2.));
    float white = .025 + .44*pow(nx,5.)*middle + gleam + .2*pow(1.-middle,3.);
    gl_FragColor = vec4(mix(tint,vec3(1.),white),1.);
  }
  #include <colorspace_fragment>
}`
export function Tube({ color, length, radius, halo=false }: { color:string, length:number, radius:number, halo?:boolean }) {
  const shader = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ tint:{ value:new Color() }, halo:{ value:halo } }), [halo])
  // R3F keeps the compiled uniform references when the material is reused.
  useLayoutEffect(()=>{
    if(shader.current) shader.current.uniforms.tint.value.set(color)
  },[color])
  return <mesh position={[0,length/2,0]} raycast={halo ? () => {} : undefined}>
    <cylinderGeometry args={halo ? [radius*3.4,radius*3.4,length+46,32,1,true] : [radius,radius,length,48]} />
    <shaderMaterial ref={shader} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}
      transparent={halo} depthWrite={!halo} {...(halo ? {blending:AdditiveBlending} : {})} />
  </mesh>
}

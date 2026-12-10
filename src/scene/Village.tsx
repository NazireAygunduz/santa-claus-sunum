import { RoundedBox, Stars } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pillow, sphere } from './geo'
import { PALETTE, glow, softClay, woodPlanks } from './materials'
import { Lantern, Pine, StringLights } from './props'
import { StaticBatch } from './StaticBatch'
import { BARN, PaddockDecor } from './Herd'

function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296)
}

/** Yumuşak tepeli karlı zemin; köy merkezinde düzleşir */
export function SnowGround() {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 260, 150, 150)
    g.rotateX(-Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const d = Math.hypot(x, z)
      const flat = THREE.MathUtils.smoothstep(d, 16, 40)
      const h =
        Math.sin(x * 0.09) * Math.cos(z * 0.07) * 1.6 +
        Math.sin(x * 0.031 + 1.3) * Math.sin(z * 0.027) * 4.5 +
        Math.sin(x * 0.21 + z * 0.17) * 0.35
      p.setY(i, h * flat + (d > 70 ? (d - 70) * 0.12 : 0) - 0.02)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E4EEF6', roughness: 0.92 }), [])
  return <mesh geometry={geom} material={mat} receiveShadow />
}

/** Gökyüzü kubbesi: alacakaranlık mavisi (fazla karanlık değil) */
export function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color('#16223F') },
          mid: { value: new THREE.Color('#344C7A') },
          bottom: { value: new THREE.Color('#7E97BA') },
          moonDir: { value: new THREE.Vector3(-0.45, 0.42, -0.79).normalize() },
        },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 moonDir; varying vec3 vDir;
          void main(){
            float h = vDir.y;
            vec3 c = mix(bottom, mid, smoothstep(-0.02, 0.22, h));
            c = mix(c, top, smoothstep(0.22, 0.85, h));
            float m = max(dot(normalize(vDir), moonDir), 0.0);
            c += vec3(0.95,0.92,0.8) * pow(m, 400.0) * 1.2;      // ay diski
            c += vec3(0.55,0.62,0.8) * pow(m, 12.0) * 0.35;       // hale
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  const ref = useRef<THREE.Mesh>(null!)
  const { camera } = useThree()
  useFrame(() => ref.current.position.copy(camera.position))
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  )
}

/** Yumuşak, sürekli yağan kar (ortam animasyonu) */
export function Snowfall({ count = 5000 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
        vertexShader: `
          uniform float uTime; uniform float uScale;
          attribute float aSize; attribute float aSpeed; attribute float aPhase;
          varying float vAlpha;
          void main(){
            vec3 p = position;
            float h = 34.0;
            p.y = mod(p.y - uTime * aSpeed, h) - 2.0;
            p.x += sin(uTime * 0.6 + aPhase) * 0.5 + sin(uTime*0.23 + aPhase*2.0) * 0.8;
            p.z += cos(uTime * 0.5 + aPhase * 1.3) * 0.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = aSize * uScale * (60.0 / -mv.z);
            vAlpha = smoothstep(0.0, 3.0, p.y + 2.0) * smoothstep(1.0, 4.0, -mv.z);
          }`,
        fragmentShader: `
          varying float vAlpha;
          void main(){
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.1, d);
            gl_FragColor = vec4(vec3(1.0, 0.99, 0.97), a * 0.9 * vAlpha);
          }`,
      }),
    [],
  )
  const geom = useMemo(() => {
    const r = rng(42)
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const speed = new Float32Array(count)
    const phase = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 80
      pos[i * 3 + 1] = r() * 34
      pos[i * 3 + 2] = (r() - 0.5) * 80 + 6
      size[i] = 1.2 + r() * 2.2
      speed[i] = 0.5 + r() * 0.6
      phase[i] = r() * 6.28
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return g
  }, [count])
  const { size } = useThree()
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime
    mat.uniforms.uScale.value = size.height / 1080
  })
  return <points geometry={geom} material={mat} frustumCulled={false} />
}

let _gable: THREE.BufferGeometry | null = null
function gablePrism() {
  if (!_gable) {
    const s = new THREE.Shape([new THREE.Vector2(-1.28, 0), new THREE.Vector2(0, 1.0), new THREE.Vector2(1.28, 0)])
    _gable = new THREE.ExtrudeGeometry(s, { depth: 2.9, bevelEnabled: false })
    _gable.rotateY(Math.PI / 2)
    _gable.translate(-1.45, 0, 0)
  }
  return _gable
}

/** Küçük köy evi */
function Cottage({ position, rotation = 0, wall = '#C98F62', roof = PALETTE.red, scale = 1 }: { position: THREE.Vector3Tuple; rotation?: number; wall?: string; roof?: string; scale?: number }) {
  const wallM = softClay(wall, { sheen: 0.2 })
  const roofM = softClay(roof, { sheen: 0.2 })
  const snow = softClay('#F4F8FA', { sheen: 0.6 })
  const win = glow('#FFC074', 2.2)
  const trim = softClay(PALETTE.cream)
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <RoundedBox args={[3, 2.2, 2.6]} radius={0.18} smoothness={4} material={wallM} position={[0, 1.1, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 2.75, 0.7 * s]} rotation={[0.72 * s, 0, 0]}>
          <RoundedBox args={[3.4, 0.16, 1.95]} radius={0.06} material={roofM} castShadow receiveShadow />
          <mesh geometry={pillow('cotSnow', 3.5, 0.2, 2.0, 0.7)} material={snow} position={[0, 0.16, 0]} castShadow />
        </group>
      ))}
      {/* üçgen alınlık prizması */}
      <mesh geometry={gablePrism()} material={wallM} position={[0, 2.18, 0]} castShadow receiveShadow />
      {/* kapı ve pencereler */}
      <RoundedBox args={[0.6, 1.1, 0.08]} radius={0.06} material={softClay(PALETTE.green)} position={[0, 0.55, 1.31]} />
      {[-0.95, 0.95].map((x) => (
        <group key={x} position={[x, 1.25, 1.31]}>
          <RoundedBox args={[0.55, 0.6, 0.05]} radius={0.06} material={win} />
          <mesh material={trim} position={[0, 0, 0.03]}>
            <boxGeometry args={[0.05, 0.6, 0.03]} />
          </mesh>
          <mesh material={trim} position={[0, 0, 0.03]}>
            <boxGeometry args={[0.55, 0.05, 0.03]} />
          </mesh>
          <mesh geometry={sphere(1, 16, 10)} material={snow} position={[0, -0.33, 0.05]} scale={[0.34, 0.06, 0.08]} />
        </group>
      ))}
      <group position={[0.8, 3.3, -0.5]}>
        <RoundedBox args={[0.4, 0.9, 0.4]} radius={0.05} material={softClay('#8F8379')} castShadow />
        <mesh geometry={pillow('cotChim', 0.5, 0.12, 0.5, 0.9)} material={snow} position={[0, 0.47, 0]} />
      </group>
    </group>
  )
}

/** Ren geyiği barınağı (dış görünüm) + kızak */
function Barn({ position, rotation = 0 }: { position: THREE.Vector3Tuple; rotation?: number }) {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodPlanks(2, 1.5, '#8A5638'), roughness: 0.85 }), [])
  const roofM = softClay('#5E7E6A', { sheen: 0.2 })
  const snow = softClay('#F4F8FA', { sheen: 0.6 })
  const inside = glow('#FFB766', 0.85)
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[5.2, 2.8, 3.4]} radius={0.15} material={wood} position={[0, 1.4, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 3.45, 0.9 * s]} rotation={[0.62 * s, 0, 0]}>
          <RoundedBox args={[5.7, 0.18, 2.4]} radius={0.06} material={roofM} castShadow />
          <mesh geometry={pillow('barnSnow', 5.8, 0.22, 2.45, 0.7)} material={snow} position={[0, 0.18, 0]} castShadow />
        </group>
      ))}
      {/* sıcak ışıklı bölmeler (ileride 9 geyik) */}
      {[-1.6, 0, 1.6].map((x) => (
        <group key={x} position={[x, 1.1, 1.71]}>
          <RoundedBox args={[1.2, 1.7, 0.05]} radius={0.12} material={inside} />
          <mesh material={softClay('#6E4630')} position={[0, -0.35, 0.06]}>
            <boxGeometry args={[1.25, 0.1, 0.06]} />
          </mesh>
          <mesh material={softClay('#6E4630')} position={[0, 0.1, 0.06]}>
            <boxGeometry args={[1.25, 0.1, 0.06]} />
          </mesh>
        </group>
      ))}
      <pointLight color="#FFB86B" intensity={5} distance={7} decay={2} position={[0, 1.6, 2.6]} />
      <StringLights from={[-2.8, 2.75, 1.85]} to={[2.8, 2.75, 1.85]} count={18} sag={0.12} />
      <Lantern position={[-2.9, 0, 2.2]} light={false} />
      <Lantern position={[2.9, 0, 2.2]} light={false} />
      {/* çelenk */}
      <mesh material={softClay('#3F6A52', { sheen: 0.6 })} position={[0, 3.25, 1.85]}>
        <torusGeometry args={[0.32, 0.1, 14, 32]} />
      </mesh>
    </group>
  )
}

export function Sleigh({ position, rotation = 0 }: { position: THREE.Vector3Tuple; rotation?: number }) {
  const red = softClay(PALETTE.red, { sheen: 0.3 })
  const gold = softClay(PALETTE.gold, { rough: 0.4 })
  const runner = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.1, 0.35, 0),
      new THREE.Vector3(-1.0, 0.05, 0),
      new THREE.Vector3(0.8, 0.05, 0),
      new THREE.Vector3(1.25, 0.25, 0),
      new THREE.Vector3(1.2, 0.55, 0),
      new THREE.Vector3(1.0, 0.45, 0),
    ])
    return new THREE.TubeGeometry(c, 60, 0.045, 10, false)
  }, [])
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[-0.45, 0.45].map((z) => (
        <mesh key={z} geometry={runner} material={gold} position={[0, 0, z]} castShadow />
      ))}
      <RoundedBox args={[1.6, 0.55, 1.1]} radius={0.18} smoothness={4} material={red} position={[-0.1, 0.6, 0]} castShadow receiveShadow />
      <RoundedBox args={[0.5, 0.75, 1.1]} radius={0.2} material={red} position={[-0.75, 0.95, 0]} castShadow />
      <mesh geometry={pillow('sleighSeat', 0.6, 0.15, 0.95, 0.6)} material={softClay(PALETTE.green, { sheen: 0.8 })} position={[-0.35, 0.92, 0]} />
      <mesh material={gold} position={[-0.1, 0.62, 0.56]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.18, 0.02, 8, 24]} />
      </mesh>
    </group>
  )
}

/** Kar üstünde küçük ayak izleri */
function Footprints({ from, to, count = 16 }: { from: [number, number]; to: [number, number]; count?: number }) {
  const mat = softClay('#C9DAE5', { sheen: 0.1 })
  const items = useMemo(() => {
    const out: { p: THREE.Vector3Tuple; r: number }[] = []
    const dir = Math.atan2(to[0] - from[0], to[1] - from[1])
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      const side = i % 2 ? 1 : -1
      const x = from[0] + (to[0] - from[0]) * t + Math.cos(dir) * 0.12 * side
      const z = from[1] + (to[1] - from[1]) * t - Math.sin(dir) * 0.12 * side
      out.push({ p: [x, 0.02, z], r: dir })
    }
    return out
  }, [from, to, count])
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} geometry={sphere(1, 12, 8)} material={mat} position={it.p} rotation={[0, it.r, 0]} scale={[0.07, 0.01, 0.12]} />
      ))}
    </group>
  )
}

function Fence({ from, to, posts = 8 }: { from: [number, number]; to: [number, number]; posts?: number }) {
  const wood = softClay('#8C5B3B')
  const snow = softClay('#F4F8FA', { sheen: 0.6 })
  const len = Math.hypot(to[0] - from[0], to[1] - from[1])
  const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
  return (
    <group position={[from[0], 0, from[1]]} rotation={[0, -ang, 0]}>
      {Array.from({ length: posts }).map((_, i) => (
        <group key={i} position={[(i / (posts - 1)) * len, 0, 0]}>
          <RoundedBox args={[0.14, 0.9, 0.14]} radius={0.04} material={wood} position={[0, 0.45, 0]} castShadow />
          <mesh geometry={sphere(0.1, 12, 8)} material={snow} position={[0, 0.92, 0]} scale={[1, 0.5, 1]} />
        </group>
      ))}
      {[0.35, 0.68].map((y) => (
        <RoundedBox key={y} args={[len, 0.08, 0.06]} radius={0.02} material={wood} position={[len / 2, y, 0]} castShadow />
      ))}
    </group>
  )
}

export function Village() {
  return (
    <StaticBatch>
      <VillageContent />
    </StaticBatch>
  )
}

function VillageContent() {
  const trees = useMemo(() => {
    const r = rng(9)
    const out: { p: THREE.Vector3Tuple; s: number }[] = []
    const avoid: [number, number, number][] = [
      [0, 0, 9],
      [-13, -6, 3.5],
      [-19, 2, 3.5],
      [-8, -16, 3.5],
      [12, -15, 3.5],
      [19, -6, 3.5],
      [14, 2.5, 5],
      [12.5, 7, 4.5],
      [16.5, 8.5, 3],
      [19.5, 5.5, 3],
      [7.5, 4.5, 3.2],
      [10.5, 4.6, 1.8],
      [0, 12, 4],
    ]
    while (out.length < 40) {
      const a = r() * Math.PI * 2
      const d = 10 + r() * 34
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d - 6
      if (z > 14 && Math.abs(x) < 12) continue // kamera iniş koridoru açık kalsın
      if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue
      out.push({ p: [x, 0, z], s: 0.9 + r() * 1.3 })
    }
    return out
  }, [])
  return (
    <group>
      <Cottage position={[-13, 0, -6]} rotation={0.5} wall="#D7A57C" roof={PALETTE.red} />
      <Cottage position={[-19, 0, 2]} rotation={1.1} wall="#E6C9A8" roof={PALETTE.green} scale={0.9} />
      <Cottage position={[-8, 0, -16]} rotation={0.2} wall="#C98F62" roof="#7A3E35" scale={1.1} />
      <Cottage position={[12, 0, -15]} rotation={-0.3} wall="#E6C9A8" roof={PALETTE.red} />
      <Cottage position={[19, 0, -6]} rotation={-0.9} wall="#D7A57C" roof={PALETTE.green} scale={0.85} />
      <Barn position={BARN.pos} rotation={BARN.rot} />
      <PaddockDecor />
      <group position={BARN.pos} rotation={[0, BARN.rot, 0]}>
        <Fence from={[-4.6, 1.8]} to={[-4.6, 5.9]} posts={5} />
        <Fence from={[4.6, 5.9]} to={[4.6, 1.8]} posts={5} />
      </group>
      {trees.map((t, i) => (
        <Pine key={i} position={t.p} scale={t.s} rotation={[0, i, 0]} shadow={Math.hypot(t.p[0], t.p[2]) < 20} />
      ))}
      <Footprints from={[0, 3.8]} to={[10.5, 5.5]} count={22} />
      <Footprints from={[-0.6, 3.8]} to={[-9, 9]} count={16} />
      <Fence from={[-6.5, 5.2]} to={[-2.2, 5.6]} posts={6} />
      <Fence from={[2.2, 5.6]} to={[6.5, 5.2]} posts={6} />
      {[
        [-2.2, 6.4],
        [2.2, 6.4],
      ].map(([x, z]) => (
        <group key={`${x}`} position={[x, 0, z]}>
          <mesh material={softClay('#3E3A36', { rough: 0.5 })} position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 1.6, 10]} />
          </mesh>
          <Lantern position={[0, 1.6, 0]} light={false} />
        </group>
      ))}
    </group>
  )
}

export function Moon() {
  return <Stars radius={180} depth={40} count={1500} factor={3} saturation={0} fade speed={0.3} />
}

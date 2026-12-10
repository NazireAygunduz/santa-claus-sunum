import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { softClay } from './materials'
import { DEER_LOOKS, Reindeer, type DeerDriver } from './Reindeer'
import { samplePath, type RouteNode } from './elfRoutes'

/** Ren geyiği barınağının konumu (Village ile ortak). */
export const BARN = { pos: [14, 0, 2.5] as THREE.Vector3Tuple, rot: -0.35 }

/**
 * Barınak önündeki ağıl yerleşimi (barınak yerel koordinatı).
 * Dizi sırası = geyiklerin geliş sırası (ileride Slayt 4'te 1/9 … 9/9).
 */
export const DEER_SPOTS: { x: number; z: number; r: number }[] = [
  { x: 0, z: 4.7, r: 0 },
  { x: -1.6, z: 4.6, r: 0.15 },
  { x: 1.6, z: 4.6, r: -0.15 },
  { x: -0.8, z: 3.25, r: 0.1 },
  { x: 0.8, z: 3.25, r: -0.1 },
  { x: -3.2, z: 4.4, r: 0.35 },
  { x: 3.2, z: 4.4, r: -0.35 },
  { x: -2.4, z: 3.1, r: 0.25 },
  { x: 2.4, z: 3.1, r: -0.25 },
]

/** Ağıl dünyasında bir noktayı dünya koordinatına çevirir. */
export function barnToWorld(x: number, z: number, y = 0): THREE.Vector3Tuple {
  const c = Math.cos(BARN.rot)
  const s = Math.sin(BARN.rot)
  return [BARN.pos[0] + x * c + z * s, y, BARN.pos[2] - x * s + z * c]
}

/** Kızak (dünya koordinatı): atölyenin önündeki bahçede, burnu +x yönünde. */
export const SLEIGH = { pos: [3.2, 0, 4.4] as THREE.Vector3Tuple, rot: 0 }

/** Kızağa koşum yerleri: 4 çift + 1 öncü (dünya koordinatı) */
export const TEAM_SPOTS: { x: number; z: number }[] = Array.from({ length: 9 }, (_, i) =>
  i < 8 ? { x: 5.3 + Math.floor(i / 2) * 1.15, z: SLEIGH.pos[2] + (i % 2 ? 0.42 : -0.42) } : { x: 5.3 + 4 * 1.15, z: SLEIGH.pos[2] },
)

/**
 * Her geyiğin tam yolu (dünya): görünmez başlangıç → ağıl girişi → ağıldaki yeri → kızaktaki yeri.
 * Rota konumu: r = 2 × geliş + koşum  (geliş = clamp(deer − i), koşum = hitch'ten kademeli).
 */
export const DEER_ROUTES: RouteNode[][] = DEER_SPOTS.map((p, i) => {
  const [sx, , sz] = barnToWorld(8.6 + (i % 3) * 0.6, 6.4 + (i % 3) * 0.45)
  const [ex, , ez] = barnToWorld(3.4, 6.5)
  const [px, , pz] = barnToWorld(p.x, p.z)
  return [
    { x: sx, z: sz, tag: 'spawn' },
    { x: ex, z: ez },
    { x: px, z: pz, yaw: BARN.rot + p.r },
    { x: TEAM_SPOTS[i].x, z: TEAM_SPOTS[i].z, yaw: Math.PI / 2 },
  ]
})

/** i. geyiğin rota konumu (sahne durumundan) */
export function deerRouteParam(anim: Record<string, number>, deer: number, i: number) {
  if (anim['sim.on']) return anim[`d${i}.r`] ?? 0
  const arrive = THREE.MathUtils.clamp(deer - i, 0, 1)
  const hitch = THREE.MathUtils.clamp(((anim.hitch ?? 0) - i * 0.05) / 0.55, 0, 1)
  return 2 * arrive + hitch
}

/** Barınaktaki (bekleyen) geyik sayısı: algoritmadaki `reindeer` değişkeni */
export function deerCount(state: { deer: number; anim: Record<string, number> }) {
  if (state.anim['sim.on']) return state.anim['sim.reindeer'] ?? 0
  return Math.max(0, Math.floor(state.deer + 1e-6) - Math.round(state.anim['deer.sub'] ?? 0))
}

/** Dokuz geyik: konumları sahne durumundan (deer, anim.hitch, anim['deer.cheer']) türetilir. */
export function Herd() {
  const groups = useRef<THREE.Group[]>([])
  const drivers = useRef<DeerDriver[]>(DEER_SPOTS.map(() => ({ visible: false, walk: 0, phase: 0, hop: 0 }))).current
  const prev = useRef<number[]>(DEER_SPOTS.map(() => -1)).current
  useFrame((_, dt) => {
    const st = live.state
    const cheer = st.anim['deer.cheer'] ?? 0
    DEER_ROUTES.forEach((route, i) => {
      const g = groups.current[i]
      if (!g) return
      const r = deerRouteParam(st.anim, st.deer, i)
      const p = samplePath(route, r)
      const d = drivers[i]
      d.visible = !(p.node && p.node.tag === 'spawn')
      g.position.set(p.x, 0, p.z)
      g.rotation.y = p.yaw
      const moving = prev[i] >= 0 && Math.abs(r - prev[i]) > 1e-5
      prev[i] = r
      d.walk = THREE.MathUtils.damp(d.walk, moving ? 1 : 0, 12, dt)
      d.phase = p.dist * 7
      // 9/9 sevinci: herkes iki kez zıplar (kademeli)
      const c = THREE.MathUtils.clamp((cheer - i * 0.03) / 0.7, 0, 1)
      d.hop = c > 0 && c < 1 ? Math.abs(Math.sin(c * Math.PI * 2)) * 0.28 : 0
    })
  }, -5)
  return (
    <group>
      {DEER_SPOTS.map((_, i) => (
        <group key={i} ref={(el) => void (groups.current[i] = el!)}>
          <Reindeer look={DEER_LOOKS[i]} driver={drivers[i]} />
        </group>
      ))}
    </group>
  )
}

/** Ağıl dekoru (statik; Village'ın birleştirilmiş grubunda çizilir). */
export function PaddockDecor() {
  const hay = softClay('#E2B867', { sheen: 0.5, rough: 0.95, normal: 0.3 })
  const wood = softClay('#8C5B3B')
  const snow = softClay('#F4F8FA', { sheen: 0.6 })
  return (
    <group position={BARN.pos} rotation={[0, BARN.rot, 0]}>
      {/* saman balyaları */}
      {[
        [-4.0, 2.3, 0.2],
        [3.9, 2.4, -0.3],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <RoundedBox args={[0.9, 0.45, 0.55]} radius={0.1} material={hay} position={[0, 0.225, 0]} castShadow receiveShadow />
          <RoundedBox args={[0.92, 0.06, 0.57]} radius={0.02} material={softClay('#B5743F')} position={[0.2, 0.225, 0]} />
          <mesh material={snow} position={[0, 0.47, 0]} scale={[0.4, 0.05, 0.24]}>
            <sphereGeometry args={[1, 16, 10]} />
          </mesh>
        </group>
      ))}
      {/* yemlik */}
      <group position={[0, 0, 2.15]}>
        <RoundedBox args={[1.8, 0.3, 0.45]} radius={0.06} material={wood} position={[0, 0.35, 0]} castShadow receiveShadow />
        <RoundedBox args={[1.6, 0.08, 0.3]} radius={0.03} material={hay} position={[0, 0.5, 0]} />
        {[-0.7, 0.7].map((x) => (
          <mesh key={x} material={wood} position={[x, 0.1, 0]}>
            <boxGeometry args={[0.1, 0.2, 0.4]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { capsule, floppyHat, sphere } from './geo'
import { PALETTE, eyeMat, softClay } from './materials'

/*
 * Noel Baba'nın "rüya baloncukları": uyuyan Noel Baba'nın başından çıkan iki
 * bulut. Solda 3 elf, sağda 9 ren geyiği rozeti (Soft 3D mini başlar).
 * Görünürlük: state.ui['wake.elves'] ve state.ui['wake.deer'].
 * Ekran yazıları (koşullar) bu bulutların altına `anchors` ile sabitlenir.
 */

const SANTA_HEAD = new THREE.Vector3(2.62, 2.15, -0.75)
export const BUBBLES = {
  elves: { center: new THREE.Vector3(0.75, 2.5, -0.35), w: 1.45, h: 0.8 },
  deer: { center: new THREE.Vector3(4.55, 2.5, -0.35), w: 1.55, h: 1.3 },
}
/** Ekran yazılarının sabitleneceği dünya noktaları (bulutların altı, Noel Baba'nın üstü). */
export const anchors = {
  'cond.elves': new THREE.Vector3(0.75, 2.5 - 0.8 / 2 - 0.22, -0.35),
  'cond.deer': new THREE.Vector3(4.55, 2.5 - 1.3 / 2 - 0.22, -0.35),
  'cond.or': new THREE.Vector3(2.62, 3.0, -0.6),
}

const easeOutBack = (x: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

function ElfBadge() {
  const skin = softClay(PALETTE.skinElf, { sheen: 0.3 })
  return (
    <group>
      <mesh geometry={sphere(0.12, 24, 16)} material={skin} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={capsule(0.03, 0.07)} material={skin} position={[0.12 * s, 0.01, -0.01]} rotation={[0, 0, -1.2 * s]} scale={[1, 1, 0.5]} />
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={sphere(0.022, 12, 8)} material={eyeMat()} position={[0.042 * s, 0.01, 0.108]} scale={[1, 1.2, 0.6]} />
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={sphere(0.025, 10, 8)} material={softClay(PALETTE.blush)} position={[0.068 * s, -0.025, 0.095]} scale={[1, 0.7, 0.5]} />
      ))}
      <group position={[0, 0.07, -0.01]} rotation={[-0.2, 0, -0.1]}>
        <mesh geometry={floppyHat('badge', 0.115, 0.22, 0.1, 0.05)} material={softClay(PALETTE.red)} />
        <mesh material={softClay(PALETTE.cream, { sheen: 0.8 })} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.115, 0.025, 10, 24]} />
        </mesh>
        <mesh geometry={sphere(0.03, 12, 8)} material={softClay(PALETTE.cream)} position={[0.1, 0.17, 0]} />
      </group>
    </group>
  )
}

function DeerBadge({ fur, light }: { fur: string; light: string }) {
  const f = softClay(fur, { sheen: 0.7 })
  const l = softClay(light, { sheen: 0.7 })
  const antler = softClay('#E8D3B0')
  return (
    <group>
      <mesh geometry={sphere(0.1, 22, 14)} material={f} />
      <mesh geometry={sphere(0.06, 16, 10)} material={l} position={[0, -0.035, 0.07]} scale={[1.05, 0.85, 0.9]} />
      <mesh geometry={sphere(0.024, 10, 8)} material={softClay('#3A2A26', { rough: 0.35 })} position={[0, -0.01, 0.125]} scale={[1.3, 0.9, 0.9]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={sphere(0.02, 10, 8)} material={eyeMat()} position={[0.042 * s, 0.025, 0.08]} scale={[1, 1.2, 0.6]} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={capsule(0.025, 0.05)} material={f} position={[0.1 * s, 0.03, -0.01]} rotation={[0, 0, -1.4 * s]} scale={[1, 1, 0.5]} />
          <mesh geometry={capsule(0.013, 0.07)} material={antler} position={[0.05 * s, 0.12, -0.02]} rotation={[0, 0, -0.45 * s]} />
          <mesh geometry={capsule(0.011, 0.03)} material={antler} position={[0.035 * s, 0.14, -0.01]} rotation={[0, 0, 0.3 * s]} />
        </group>
      ))}
    </group>
  )
}

/** Yumuşak bulut: düzleştirilmiş kürelerden oluşan rüya baloncuğu */
function Cloud({ w, h }: { w: number; h: number }) {
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#FFF6EA', emissive: '#FFE9CC', emissiveIntensity: 0.14, roughness: 0.95 }),
    [],
  )
  const puffs = useMemo(() => {
    const out: { p: THREE.Vector3Tuple; s: number }[] = [{ p: [0, 0, 0], s: Math.max(w, h) * 0.42 }]
    const n = 10
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      out.push({ p: [Math.cos(a) * w * 0.42, Math.sin(a) * h * 0.4, -0.02], s: Math.min(w, h) * (0.26 + 0.06 * ((i * 7) % 3)) })
    }
    return out
  }, [w, h])
  return (
    <group scale={[1, 1, 0.28]}>
      {puffs.map((c, i) => (
        <mesh key={i} geometry={sphere(1, 24, 16)} material={mat} position={c.p} scale={c.s} />
      ))}
    </group>
  )
}

function Bubble({ which, children }: { which: 'elves' | 'deer'; children: ReactNode }) {
  const b = BUBBLES[which]
  const group = useRef<THREE.Group>(null!)
  const cloud = useRef<THREE.Group>(null!)
  const trail = useRef<THREE.Mesh[]>([])
  const items = useRef<THREE.Group>(null!)
  const trailMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFF6EA', emissive: '#FFE9CC', emissiveIntensity: 0.14, roughness: 0.95 }), [])
  const trailPts = useMemo(
    () => [0.2, 0.42, 0.66].map((t) => SANTA_HEAD.clone().lerp(b.center, t).add(new THREE.Vector3(0, Math.sin(t * Math.PI) * 0.25 - (1 - t) * 0.1, 0.1))),
    [b],
  )

  useFrame(({ clock }) => {
    const v = live.state.ui[`wake.${which}`] ?? 0
    group.current.visible = v > 0.001
    if (!group.current.visible) return
    const t = clock.elapsedTime
    // önce iz baloncukları, sonra bulut, sonra rozetler sırayla
    trail.current.forEach((m, i) => m && m.scale.setScalar(0.05 + 0.03 * i).multiplyScalar(easeOutBack(clamp01((v - i * 0.1) / 0.25))))
    const cv = easeOutBack(clamp01((v - 0.2) / 0.4))
    cloud.current.scale.setScalar(Math.max(0.0001, cv))
    cloud.current.position.y = Math.sin(t * 0.8 + (which === 'deer' ? 1 : 0)) * 0.03
    const kids = items.current.children
    kids.forEach((k, i) => {
      const p = easeOutBack(clamp01((v - 0.45 - (i / kids.length) * 0.4) / 0.2))
      k.scale.setScalar(Math.max(0.0001, p))
      k.position.y = k.userData.y + Math.sin(t * 1.6 + i * 0.9) * 0.012
    })
  })

  return (
    <group ref={group}>
      {trailPts.map((p, i) => (
        <mesh key={i} ref={(el) => void (trail.current[i] = el!)} geometry={sphere(1, 20, 14)} material={trailMat} position={p} />
      ))}
      <group position={b.center} rotation={[0, 0, 0]}>
        <group ref={cloud}>
          <Cloud w={b.w} h={b.h} />
          <group ref={items} position={[0, 0, 0.16]}>
            {children}
          </group>
        </group>
      </group>
    </group>
  )
}

const DEER_COLORS = [
  ['#A9764F', '#F1DCC0'],
  ['#7E5236', '#E9CDAE'],
  ['#B9865C', '#F4E2C8'],
  ['#8C5E3E', '#EED6B8'],
  ['#A06E48', '#F1DCC0'],
  ['#6F4A33', '#E6C9A8'],
  ['#B07C54', '#F4E2C8'],
  ['#94643F', '#EDD3B3'],
  ['#7A5035', '#E9CDAE'],
]

export function DreamBubbles() {
  return (
    <group>
      <Bubble which="elves">
        {[-1, 0, 1].map((i) => (
          <group key={i} position={[i * 0.4, 0, 0]} scale={1.2} userData={{ y: 0 }}>
            <ElfBadge />
          </group>
        ))}
      </Bubble>
      <Bubble which="deer">
        {DEER_COLORS.map(([f, l], i) => {
          const y = (1 - Math.floor(i / 3)) * 0.34 - 0.03
          return (
            <group key={i} position={[((i % 3) - 1) * 0.4, y, 0]} scale={1.25} userData={{ y }}>
              <DeerBadge fur={f} light={l} />
            </group>
          )
        })}
      </Bubble>
    </group>
  )
}

import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { arc, capsule, softLathe, sphere } from './geo'
import { PALETTE, eyeMat, glow, softClay } from './materials'

export interface DeerLook {
  fur: string
  /** karın / ağız çevresi açık tonu */
  light: string
  nose?: string
  bell?: boolean
  scarf?: string
  /** boynuz biçimi: 0 kısa, 1 biraz dallı */
  antler?: 0 | 1
  /** tek kulak kıvrık */
  floppy?: boolean
  scale?: number
  seed: number
}

export const DEER_LOOKS: DeerLook[] = [
  { fur: '#A9764F', light: '#F1DCC0', bell: true, seed: 1 },
  { fur: '#7E5236', light: '#E9CDAE', scarf: PALETTE.red, seed: 2, antler: 1 },
  { fur: '#B9865C', light: '#F4E2C8', seed: 3, floppy: true, scale: 0.94 },
  { fur: '#8C5E3E', light: '#EED6B8', seed: 4, antler: 1, nose: '#E58C8C' },
  { fur: '#A06E48', light: '#F1DCC0', scarf: PALETTE.greenSoft, seed: 5 },
  { fur: '#6F4A33', light: '#E6C9A8', bell: true, seed: 6, antler: 1, scale: 1.04 },
  { fur: '#B07C54', light: '#F4E2C8', seed: 7, floppy: true },
  { fur: '#94643F', light: '#EDD3B3', scarf: PALETTE.gold, seed: 8, scale: 0.96 },
  { fur: '#7A5035', light: '#E9CDAE', bell: true, seed: 9, antler: 1 },
]

const BODY: [number, number][] = [
  [0, 0], [0.2, 0.04], [0.29, 0.2], [0.31, 0.42], [0.28, 0.62], [0.18, 0.76], [0, 0.8],
]
const EAR: [number, number][] = [
  [0, 0], [0.06, 0.04], [0.075, 0.12], [0.05, 0.2], [0.015, 0.25], [0, 0.26],
]

/** Yumuşak, kısa boynuz: ana dal + küçük çatal (tüp geometri) */
function useAntlerGeo(kind: 0 | 1) {
  return useMemo(() => {
    const main = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.1, -0.01),
      new THREE.Vector3(0.09, 0.19, -0.03),
      new THREE.Vector3(0.16, 0.24, -0.02),
    ])
    const tine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0.12, -0.015),
      new THREE.Vector3(0.02, 0.2, 0.0),
      new THREE.Vector3(kind ? 0.0 : 0.03, kind ? 0.28 : 0.23, 0.02),
    ])
    return [new THREE.TubeGeometry(main, 16, 0.028, 8), new THREE.TubeGeometry(tine, 10, 0.022, 8)]
  }, [kind])
}

/**
 * Ren geyiği — fasulye gövde, kısa tombul bacaklar, iri gözler, yumuşak boynuz.
 * Orijin: ayakların ortası (zemin). Yüz +z yönüne bakar.
 * `appear` (0–1) giriş animasyonu: küçük zıplama ile belirir (anticipation + squash).
 */
/** Dışarıdan sürülen geyik durumu (Herd yazar). */
export interface DeerDriver {
  visible: boolean
  /** yürüme miktarı 0–1 */
  walk: number
  /** adım fazı (radyan) */
  phase: number
  /** sevinç zıplaması yüksekliği */
  hop: number
}

export function Reindeer({ look, driver, ...props }: { look: DeerLook; driver?: DeerDriver } & ThreeElements['group']) {
  const legs = useRef<THREE.Group[]>([])
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const ears = useRef<THREE.Group[]>([])
  const tail = useRef<THREE.Mesh>(null!)
  const eyes = useRef<THREE.Group[]>([])
  const fur = softClay(look.fur, { sheen: 0.7, rough: 0.85, normal: 0.12 })
  const light = softClay(look.light, { sheen: 0.7, rough: 0.9, normal: 0.12 })
  const hoof = softClay('#4A3428', { rough: 0.5 })
  const antlerM = softClay('#E8D3B0', { sheen: 0.3 })
  const blush = softClay(PALETTE.blush, { sheen: 0.2 })
  const noseM = softClay(look.nose ?? '#3A2A26', { rough: 0.35, sheen: 0.3 })
  const innerEar = softClay('#E9A79A', { sheen: 0.3 })
  const [antlerMain, antlerTine] = useAntlerGeo(look.antler ?? 0)
  const seed = look.seed

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed * 2.3
    root.current.visible = driver ? driver.visible : true
    if (!root.current.visible) return
    const walk = driver ? driver.walk : 0
    const ph = driver ? driver.phase : 0
    const hop = driver ? driver.hop : 0
    // zıplarken squash & stretch
    const sq = 1 + hop * 0.35
    const s = look.scale ?? 1
    root.current.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq))
    root.current.position.y = hop + Math.abs(Math.sin(ph)) * 0.05 * walk
    // tırıs: çapraz bacak çiftleri birlikte
    legs.current.forEach((l, i) => l && (l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 * walk))

    const breath = Math.sin(t * 1.6)
    body.current.scale.set(1 + 0.02 * breath, 1 + 0.025 * breath, 1)
    // baş: yavaşça etrafa bakar
    head.current.rotation.y = 0.35 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + seed)
    head.current.rotation.z = 0.08 * Math.sin(t * 0.27 + 1)
    head.current.position.y = 0.86 + 0.01 * breath
    // kulak seğirmesi (ara sıra hızlı küçük hareket)
    const twitch = (k: number) => {
      const p = ((t + k) % 4.3) / 4.3
      return p > 0.9 ? Math.sin(((p - 0.9) / 0.1) * Math.PI * 2) * 0.35 : 0
    }
    ears.current.forEach((e, i) => e && (e.rotation.x = twitch(i * 1.7)))
    // kuyruk
    tail.current.rotation.z = Math.sin(t * 5) * 0.4 * Math.max(0, Math.sin(t * 0.7))
    // göz kırpma
    const bp = (t % 3.7) / 3.7
    const blink = bp > 0.95 ? 1 - Math.sin(((bp - 0.95) / 0.05) * Math.PI) * 0.92 : 1
    eyes.current.forEach((e) => e && (e.scale.y = blink))
  })

  return (
    <group {...props}>
      <group ref={root}>
        {/* bacaklar */}
        {[
          [-0.15, 0.2],
          [0.15, 0.2],
          [-0.15, -0.22],
          [0.15, -0.22],
        ].map(([x, z], i) => (
          <group key={i} ref={(el) => void (legs.current[i] = el!)} position={[x, 0.34, z]}>
            <mesh geometry={capsule(0.07, 0.2)} material={fur} position={[0, -0.14, 0]} castShadow />
            <mesh geometry={sphere(0.075, 16, 10)} material={hoof} position={[0, -0.295, 0.01]} scale={[1, 0.6, 1.15]} />
          </group>
        ))}

        {/* gövde (yatay fasulye) */}
        <group ref={body} position={[0, 0.5, 0]}>
          <mesh geometry={softLathe('deerBody', BODY, 36)} material={fur} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.4]} castShadow receiveShadow />
          <mesh geometry={sphere(0.2)} material={light} position={[0, -0.12, 0.08]} scale={[1.05, 0.7, 1.6]} />
          <mesh ref={tail} geometry={sphere(0.07, 14, 10)} material={light} position={[0, 0.12, -0.42]} />
        </group>

        {/* boyun */}
        <mesh geometry={capsule(0.13, 0.2)} material={fur} position={[0, 0.72, 0.27]} rotation={[0.45, 0, 0]} castShadow />
        {look.bell && (
          <group position={[0, 0.66, 0.36]} rotation={[0.45, 0, 0]}>
            <mesh material={softClay(PALETTE.red)} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.13, 0.025, 8, 28]} />
            </mesh>
            <mesh geometry={softLathe('dbell', [[0, -0.01], [0.055, 0], [0.05, 0.03], [0.03, 0.07], [0, 0.08]], 16)} material={softClay(PALETTE.gold, { rough: 0.35 })} position={[0, -0.04, 0.13]} rotation={[-0.45, 0, 0]} />
          </group>
        )}
        {look.scarf && (
          <group position={[0, 0.68, 0.32]} rotation={[0.45, 0, 0]}>
            <mesh material={softClay(look.scarf, { sheen: 0.8, rough: 0.9, normal: 0.2 })} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.135, 0.05, 10, 28]} />
            </mesh>
            <mesh geometry={capsule(0.045, 0.14)} material={softClay(look.scarf, { sheen: 0.8, rough: 0.9, normal: 0.2 })} position={[0.09, -0.1, 0.1]} rotation={[0.2, 0, 0.25]} castShadow />
          </group>
        )}

        {/* baş */}
        <group ref={head} position={[0, 0.86, 0.38]}>
          <mesh geometry={sphere(0.22)} material={fur} castShadow />
          {/* burun-ağız (açık ton) */}
          <mesh geometry={sphere(0.13)} material={light} position={[0, -0.07, 0.15]} scale={[1.05, 0.85, 0.95]} />
          <mesh geometry={sphere(0.05, 18, 12)} material={noseM} position={[0, -0.02, 0.27]} scale={[1.25, 0.9, 0.9]} />
          <mesh geometry={sphere(0.012, 8, 6)} material={glow('#ffffff', 0.8)} position={[0.02, 0.005, 0.31]} />
          <mesh geometry={arc(0.03, 0.008, Math.PI * 0.8)} material={eyeMat()} position={[0, -0.1, 0.25]} />
          {/* gözler */}
          {[-1, 1].map((s, i) => (
            <group key={s} ref={(el) => void (eyes.current[i] = el!)} position={[0.095 * s, 0.05, 0.17]} rotation={[0, 0.35 * s, 0]}>
              <mesh geometry={sphere(0.045, 18, 12)} material={eyeMat()} scale={[1, 1.15, 0.6]} />
              <mesh geometry={sphere(0.013, 8, 6)} material={glow('#ffffff', 1.2)} position={[0.014, 0.022, 0.022]} />
            </group>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} geometry={sphere(0.045, 14, 10)} material={blush} position={[0.13 * s, -0.05, 0.14]} scale={[1, 0.7, 0.5]} />
          ))}
          {/* kulaklar */}
          {[-1, 1].map((s, i) => (
            <group key={s} ref={(el) => void (ears.current[i] = el!)} position={[0.19 * s, 0.07, -0.02]} rotation={[0, 0, (-1.5 + (look.floppy && s > 0 ? 0.7 : 0)) * s]}>
              <mesh geometry={softLathe('deerEar', EAR, 16)} material={fur} scale={[1, 1, 0.45]} castShadow />
              <mesh geometry={softLathe('deerEar', EAR, 16)} material={innerEar} scale={[0.6, 0.75, 0.3]} position={[0, 0.02, 0.012]} />
            </group>
          ))}
          {/* boynuzlar */}
          {[-1, 1].map((s) => (
            <group key={s} position={[0.09 * s, 0.17, -0.04]} scale={[s, 1, 1]}>
              <mesh geometry={antlerMain} material={antlerM} castShadow />
              <mesh geometry={antlerTine} material={antlerM} />
              <mesh geometry={sphere(0.03, 10, 8)} material={antlerM} position={[0.16, 0.24, -0.02]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

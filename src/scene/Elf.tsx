import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { arc, capsule, floppyHat, softLathe, sphere } from './geo'
import { PALETTE, eyeMat, glow, softClay } from './materials'

export type ElfActivity = 'hammer' | 'paint' | 'hold' | 'wrap' | 'idle'
export type ElfMood = 'curious' | 'clumsy' | 'cheerful' | 'sad'

export interface ElfLook {
  tunic: string
  hat: string
  collar: string
  shoes: string
  legs: string
  mood: ElfMood
  hatBend?: number
  scale?: number
  freckles?: boolean
  seed?: number
}

/**
 * Dışarıdan (hikâye) sürülen elf durumu. Her karede ElfActor tarafından yazılır.
 * face: 0 = kendi mizacı, 1 = şaşkın/endişeli, 2 = mutlu, 3 = üzgün
 */
export interface ElfDriver {
  face: number
  /** yürüme miktarı 0–1 (bacak/kol salınımı) */
  walk: number
  /** yürüyüş fazı (radyan) — kat edilen yoldan hesaplanır */
  phase: number
  /** iş başında mı (aktivite animasyonu) */
  working: boolean
}

const BODY: [number, number][] = [
  [0, 0], [0.19, 0.02], [0.25, 0.12], [0.245, 0.26], [0.19, 0.39], [0.11, 0.45], [0, 0.47],
]
const EAR: [number, number][] = [
  [0, 0], [0.07, 0.03], [0.068, 0.09], [0.04, 0.16], [0.012, 0.21], [0, 0.22],
]

/**
 * Elf — minik gövde, büyük yuvarlak kafa, sivri kulaklar, ponponlu şapka.
 * Orijin: ayak tabanı. Yüz +z yönüne bakar.
 */
export function Elf({ look, activity = 'idle', driver, children, ...props }: { look: ElfLook; activity?: ElfActivity; driver?: ElfDriver } & ThreeElements['group']) {
  const root = useRef<THREE.Group>(null!)
  const torso = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const eyes = useRef<THREE.Group[]>([])
  const pom = useRef<THREE.Mesh>(null!)
  const legsRef = useRef<THREE.Group[]>([])
  const tool = useRef<THREE.Group>(null)
  const mouths = useRef<Record<string, THREE.Mesh | null>>({})
  const brows = useRef<THREE.Mesh[]>([])
  const ears = useRef<THREE.Mesh[]>([])
  const eyeBalls = useRef<THREE.Mesh[]>([])

  const seed = look.seed ?? 0
  const tunic = softClay(look.tunic)
  const hatM = softClay(look.hat)
  const collar = softClay(look.collar)
  const skin = softClay(PALETTE.skinElf, { sheen: 0.3 })
  const blush = softClay(PALETTE.blush, { sheen: 0.2 })
  const shoes = softClay(look.shoes)
  const legs = softClay(look.legs)
  const fur = softClay(PALETTE.cream, { sheen: 0.8, rough: 0.9, normal: 0.15 })
  const gold = softClay(PALETTE.gold, { rough: 0.4, sheen: 0.2 })
  const brow = softClay('#8A5A3C')

  const bend = look.hatBend ?? 0.24

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed * 1.7
    const breath = Math.sin(t * 1.9)
    const working = driver ? driver.working : true
    const walk = driver ? driver.walk : 0
    const act: ElfActivity = working ? activity : activity === 'wrap' || activity === 'hold' ? 'hold' : 'idle'
    if (tool.current) tool.current.visible = working

    // yüz ifadesi
    const face = driver ? driver.face : 0
    const m: ElfMood = face === 1 ? 'curious' : face === 2 ? 'cheerful' : face === 3 ? 'sad' : look.mood
    for (const [k, mesh] of Object.entries(mouths.current)) if (mesh) mesh.visible = k === m
    brows.current.forEach((b, i) => {
      if (!b) return
      const s = i === 0 ? -1 : 1
      const lift = m === 'curious' ? 0.035 : m === 'clumsy' && s > 0 ? 0.035 : m === 'cheerful' ? 0.012 : 0
      const ang = m === 'sad' ? 0.35 * s : m === 'cheerful' ? -0.15 * s : m === 'curious' ? -0.1 * s : 0
      b.position.y = 0.1 + lift
      b.rotation.z = Math.PI / 2 + ang
    })
    ears.current.forEach((e, i) => {
      if (!e) return
      const s = i === 0 ? -1 : 1
      e.rotation.z = -1.15 * s + (m === 'sad' ? 0.35 * s : 0)
    })
    eyeBalls.current.forEach((e) => e && (e.scale.y = m === 'curious' ? 1.35 : 1.15))
    torso.current.scale.set(1 + 0.02 * breath, 1 + 0.025 * breath, 1 + 0.02 * breath)

    // ara sıra baş eğme (yumuşak, düzensiz)
    const tilt = Math.sin(t * 0.43) * Math.sin(t * 0.17 + seed)
    head.current.rotation.z = 0.12 * tilt * (1 - walk) + (m === 'clumsy' ? 0.08 : 0) + (m === 'curious' ? 0.12 * Math.sin(t * 0.9) : 0)
    head.current.position.y = 0.64 + 0.008 * breath
    root.current.position.y = 0

    // göz kırpma (her elf farklı ritimde)
    const period = 3.2 + (seed % 3) * 0.7
    const bp = (t % period) / period
    const blink = bp > 0.96 ? 1 - Math.sin(((bp - 0.96) / 0.04) * Math.PI) * 0.92 : 1
    eyes.current.forEach((e) => e && (e.scale.y = blink))

    // aktiviteye göre kollar
    armR.current.rotation.z = 0.18
    armL.current.rotation.z = -0.18
    head.current.rotation.x = 0
    if (act === 'hammer') {
      // anticipation (kaldır) → hızlı vuruş → küçük geri sekme
      const c = (t * 0.9) % 1
      let a: number
      if (c < 0.55) a = THREE.MathUtils.smoothstep(c, 0, 0.55) // yavaş kaldırış
      else if (c < 0.66) a = 1 - (c - 0.55) / 0.11 // hızlı iniş
      else a = Math.max(0, Math.sin(((c - 0.66) / 0.34) * Math.PI) * 0.08) // sekme
      armR.current.rotation.x = -0.9 - a * 1.5
      armL.current.rotation.x = -0.75
      head.current.rotation.x = 0.28 - a * 0.08
      root.current.position.y = c > 0.62 && c < 0.7 ? -0.01 : 0 // vuruşta mini squash
      torso.current.scale.y *= c > 0.62 && c < 0.72 ? 0.97 : 1
    } else if (act === 'paint') {
      armR.current.rotation.x = -0.95 + Math.sin(t * 3) * 0.12
      armR.current.rotation.z = 0.15 + Math.cos(t * 3) * 0.1
      armL.current.rotation.x = -0.7
      head.current.rotation.x = 0.25 + Math.sin(t * 3) * 0.02
    } else if (act === 'wrap') {
      // hediye paketleme: kollar sırayla kurdele sarar
      armR.current.rotation.x = -1.05 + Math.sin(t * 3.2) * 0.14
      armL.current.rotation.x = -1.05 + Math.sin(t * 3.2 + Math.PI) * 0.14
      armR.current.rotation.z = 0.25 + Math.cos(t * 3.2) * 0.08
      armL.current.rotation.z = -0.25 + Math.cos(t * 3.2 + Math.PI) * 0.08
      head.current.rotation.x = 0.22 + Math.sin(t * 1.6) * 0.03
    } else if (act === 'hold') {
      armR.current.rotation.x = -1.05 + Math.sin(t * 1.4) * 0.05
      armL.current.rotation.x = -1.05 + Math.sin(t * 1.4) * 0.05
      head.current.rotation.x = 0.18
    } else {
      armR.current.rotation.x = 0.05 * breath
      armL.current.rotation.x = -0.05 * breath
    }
    // yürüyüş: bacaklar, kollar (hediye tutmuyorsa), hafif zıplama
    const ph = driver ? driver.phase : 0
    legsRef.current.forEach((l, i) => l && (l.rotation.x = Math.sin(ph + (i ? Math.PI : 0)) * 0.6 * walk))
    if (walk > 0.001) {
      root.current.position.y += Math.abs(Math.sin(ph)) * 0.045 * walk
      head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, 0.05, walk)
      if (act !== 'hold') {
        armR.current.rotation.x = THREE.MathUtils.lerp(armR.current.rotation.x, -Math.sin(ph) * 0.55, walk)
        armL.current.rotation.x = THREE.MathUtils.lerp(armL.current.rotation.x, Math.sin(ph) * 0.55, walk)
      }
    }
    // ponpon "follow through"
    pom.current.position.x = bend + 0.015 * Math.sin(t * 2.3)
  })

  const mood = look.mood
  return (
    <group {...props}>
      <group ref={root} scale={look.scale ?? 1}>
        {/* Ayakkabılar (kıvrık uçlu) ve bacaklar */}
        {[-1, 1].map((s) => (
          <group key={s} ref={(el) => void (legsRef.current[s < 0 ? 0 : 1] = el!)} position={[0.09 * s, 0.24, 0]}>
            <mesh geometry={capsule(0.06, 0.12)} material={legs} position={[0, -0.09, 0]} castShadow />
            <mesh geometry={sphere(0.085)} material={shoes} position={[0, -0.195, 0.04]} scale={[0.95, 0.58, 1.55]} castShadow receiveShadow />
            <mesh geometry={sphere(0.035)} material={shoes} position={[0, -0.155, 0.165]} castShadow />
            <mesh geometry={sphere(0.018)} material={gold} position={[0, -0.125, 0.18]} />
          </group>
        ))}

        {/* Gövde */}
        <group ref={torso} position={[0, 0.2, 0]}>
          <mesh geometry={softLathe('elfBody', BODY)} material={tunic} castShadow receiveShadow />
          <mesh material={softClay('#4A3428', { rough: 0.5 })} position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.248, 0.03, 10, 40]} />
          </mesh>
          <mesh material={gold} position={[0, 0.13, 0.25]}>
            <boxGeometry args={[0.07, 0.06, 0.03]} />
          </mesh>
          {/* zikzak yaka */}
          {Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2
            return (
              <mesh key={i} geometry={sphere(0.055, 16, 12)} material={collar} position={[Math.sin(a) * 0.13, 0.42, Math.cos(a) * 0.13]} scale={[1, 0.55, 1]} castShadow />
            )
          })}
          {[0.32, 0.22].map((y) => (
            <mesh key={y} geometry={sphere(0.022)} material={gold} position={[0, y, 0.235]} />
          ))}

          {/* Kollar: omuzdan pivot */}
          {[
            { s: 1, ref: armR },
            { s: -1, ref: armL },
          ].map(({ s, ref }) => (
            <group key={s} ref={ref} position={[0.2 * s, 0.37, 0]} rotation={[0, 0, 0.18 * s]}>
              <mesh geometry={capsule(0.055, 0.17)} material={tunic} position={[0, -0.12, 0]} castShadow />
              <mesh material={fur} position={[0, -0.215, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.055, 0.022, 8, 20]} />
              </mesh>
              <mesh geometry={sphere(0.058)} material={skin} position={[0, -0.27, 0]} castShadow />
              {s === 1 && activity === 'hammer' && (
                <group ref={tool} position={[0, -0.28, 0.02]}>
                  <mesh geometry={capsule(0.016, 0.16)} material={softClay('#B8875E')} position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]} castShadow />
                  <mesh geometry={capsule(0.035, 0.06)} material={softClay('#7D8A93', { rough: 0.45 })} position={[0, 0, 0.18]} rotation={[0, 0, Math.PI / 2]} castShadow />
                </group>
              )}
              {s === 1 && activity === 'paint' && (
                <group ref={tool} position={[0, -0.28, 0.02]}>
                  <mesh geometry={capsule(0.012, 0.14)} material={softClay(PALETTE.gold)} position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow />
                  <mesh geometry={sphere(0.02)} material={softClay(PALETTE.red)} position={[0, 0, 0.16]} scale={[1, 1, 1.6]} />
                </group>
              )}
            </group>
          ))}
        </group>

        {/* Baş */}
        <group ref={head} position={[0, 0.64, 0]}>
          <group position={[0, 0.25, 0]}>
            <mesh geometry={sphere(0.27)} material={skin} castShadow receiveShadow />
            {/* kulaklar */}
            {[-1, 1].map((s) => (
              <mesh
                key={s}
                ref={(el) => void (ears.current[s < 0 ? 0 : 1] = el!)}
                geometry={softLathe('elfEar', EAR, 24)}
                material={skin}
                position={[0.245 * s, 0.02, -0.02]}
                rotation={[0, 0, -1.15 * s + (mood === 'sad' ? 0.35 * s : 0)]}
                scale={[1, 1, 0.45]}
                castShadow
              />
            ))}
            {/* gözler */}
            {[-1, 1].map((s, i) => (
              <group key={s} ref={(el) => void (eyes.current[i] = el!)} position={[0.095 * s, 0.02, 0.24]}>
                <mesh ref={(el) => void (eyeBalls.current[i] = el!)} geometry={sphere(0.045)} material={eyeMat()} scale={[1, mood === 'curious' ? 1.3 : 1.15, 0.6]} />
                <mesh geometry={sphere(0.013)} material={glow('#ffffff', 1.2)} position={[0.016, 0.022, 0.025]} />
              </group>
            ))}
            {/* kaşlar */}
            {[-1, 1].map((s) => {
              const lift = mood === 'curious' ? 0.03 : mood === 'clumsy' && s > 0 ? 0.035 : 0
              const ang = mood === 'sad' ? 0.35 * s : mood === 'cheerful' ? -0.15 * s : 0
              return (
                <mesh key={s} ref={(el) => void (brows.current[s < 0 ? 0 : 1] = el!)} geometry={capsule(0.014, 0.05)} material={brow} position={[0.1 * s, 0.1 + lift, 0.235]} rotation={[0, 0, Math.PI / 2 + ang]} />
              )
            })}
            {/* yanaklar, burun */}
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={sphere(0.055)} material={blush} position={[0.15 * s, -0.05, 0.205]} scale={[1, 0.7, 0.5]} />
            ))}
            <mesh geometry={sphere(0.042)} material={softClay('#F2B49A', { sheen: 0.25 })} position={[0, -0.02, 0.27]} />
            {look.freckles &&
              [
                [-0.13, -0.01],
                [-0.16, -0.035],
                [0.13, -0.01],
                [0.165, -0.03],
              ].map(([x, y], i) => (
                <mesh key={i} geometry={sphere(0.008)} material={brow} position={[x, y, 0.225]} />
              ))}
            {/* ağız */}
            <mesh ref={(el) => void (mouths.current.curious = el)} visible={mood === 'curious'} geometry={sphere(0.022)} material={eyeMat()} position={[0, -0.1, 0.25]} scale={[1, 1.2, 0.5]} />
            <mesh ref={(el) => void (mouths.current.sad = el)} visible={mood === 'sad'} geometry={arc(0.03, 0.009, Math.PI * 0.8)} material={eyeMat()} position={[0, -0.12, 0.25]} rotation={[0, 0, Math.PI]} />
            <mesh ref={(el) => void (mouths.current.cheerful = el)} visible={mood === 'cheerful'} geometry={arc(0.05, 0.01, Math.PI * 0.85)} material={eyeMat()} position={[0, -0.08, 0.252]} />
            <mesh ref={(el) => void (mouths.current.clumsy = el)} visible={mood === 'clumsy'} geometry={arc(0.035, 0.01, Math.PI * 0.85)} material={eyeMat()} position={[0.03, -0.08, 0.252]} rotation={[0, 0, 0.3]} />
            {/* şapka */}
            <group position={[0, 0.16, -0.02]} rotation={[-0.2, 0, -0.08]}>
              <mesh geometry={floppyHat(`elf${bend}`, 0.25, 0.52, bend, 0.12)} material={hatM} castShadow />
              <mesh material={fur} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.25, 0.055, 14, 40]} />
              </mesh>
              <mesh ref={pom} geometry={sphere(0.065)} material={fur} position={[bend, 0.4, 0]} castShadow />
            </group>
          </group>
        </group>
        {children}
      </group>
    </group>
  )
}

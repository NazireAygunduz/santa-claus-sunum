import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { Elf, type ElfLook } from './Elf'
import { capsule, pillow, softLathe, sphere } from './geo'
import { PALETTE, glow, matte, rugTexture, softClay, stoneTexture, wallpaper, woodPlanks } from './materials'
import { Gift, InteriorWindow, Lantern, Stocking, StringLights, Teddy, ToyTrain, XmasTree } from './props'
import { Santa } from './Santa'
import { DoorFrame, ElfActor, Ledger, SantaActor, LooseWheel, RingingBell, RopeBarrier, SantaDoor, SignalOrb } from './Story'
import { StaticBatch } from './StaticBatch'

/*
 * Noel Baba'nın atölyesi — "dollhouse" kesiti.
 * Yerel koordinatlar: iç zemin y = 0. x < 0.6 elf atölyesi, x > 0.6 Noel Baba'nın odası.
 * Ön duvar sahne durumundaki `frontWall` değeriyle soluklaşıp kaybolur.
 */

export const H = 3.4 // duvar yüksekliği
const W = 6.1 // yarı genişlik
const BACK = -3.6
const FRONT = 2.6
const RIDGE_Z = -0.5
const RIDGE_Y = H + 2
const PITCH = Math.atan2(2, 3.5)

const ELVES: { look: ElfLook; activity: 'hammer' | 'paint' | 'hold' | 'wrap'; pos: THREE.Vector3Tuple; rot: number }[] = [
  {
    look: { tunic: PALETTE.greenSoft, hat: PALETTE.red, collar: PALETTE.red, shoes: PALETTE.red, legs: PALETTE.cream, mood: 'curious', hatBend: 0.26, seed: 1 },
    activity: 'hammer',
    pos: [-3.85, 0, -1.4],
    rot: 0.05,
  },
  {
    look: { tunic: PALETTE.red, hat: PALETTE.green, collar: PALETTE.gold, shoes: PALETTE.green, legs: '#E9D9C3', mood: 'clumsy', hatBend: -0.3, freckles: true, seed: 2, scale: 0.94 },
    activity: 'paint',
    pos: [-2.4, 0, -1.4],
    rot: -0.05,
  },
  {
    look: { tunic: PALETTE.green, hat: PALETTE.redSoft, collar: PALETTE.cream, shoes: PALETTE.gingerDark, legs: PALETTE.red, mood: 'cheerful', hatBend: 0.22, seed: 3, scale: 1.04 },
    activity: 'wrap',
    pos: [-1.3, 0, -0.05],
    rot: -0.75,
  },
  {
    // 4. elf: Slayt 3'te sonradan gelir
    look: { tunic: PALETTE.redSoft, hat: PALETTE.greenSoft, collar: PALETTE.gold, shoes: PALETTE.red, legs: PALETTE.cream, mood: 'cheerful', hatBend: -0.24, seed: 4, scale: 0.97, freckles: true },
    activity: 'hammer',
    pos: [-5.4, 0, 1.7],
    rot: 1.2,
  },
]

/** Noel Baba'nın kapısının üstündeki zil */
const BELL_POS: THREE.Vector3Tuple = [0.48, 2.12, -0.9]

function Shelf({ x, y, w }: { x: number; y: number; w: number }) {
  const wood = softClay('#8C5B3B', { rough: 0.8 })
  return (
    <group position={[x, y, BACK + 0.3]}>
      <RoundedBox args={[w, 0.07, 0.42]} radius={0.025} material={wood} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} material={wood} position={[(w / 2 - 0.15) * s, -0.12, -0.08]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.05, 0.2, 0.22]} />
        </mesh>
      ))}
    </group>
  )
}

function Drum(p: { position: THREE.Vector3Tuple }) {
  return (
    <group position={p.position}>
      <mesh material={softClay(PALETTE.red)} position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.2, 24]} />
      </mesh>
      {[0.005, 0.195].map((y) => (
        <mesh key={y} material={softClay(PALETTE.gold, { rough: 0.4 })} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.122, 0.015, 8, 28]} />
        </mesh>
      ))}
      <mesh material={softClay(PALETTE.cream)} position={[0, 0.201, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.01, 24]} />
      </mesh>
    </group>
  )
}

function ToySoldier({ position, color = PALETTE.red }: { position: THREE.Vector3Tuple; color?: string }) {
  return (
    <group position={position}>
      <mesh geometry={capsule(0.05, 0.12)} material={softClay(color)} position={[0, 0.12, 0]} castShadow />
      <mesh geometry={sphere(0.045)} material={softClay(PALETTE.skin)} position={[0, 0.26, 0]} castShadow />
      <mesh material={softClay('#2C2522')} position={[0, 0.33, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.045, 0.09, 16]} />
      </mesh>
    </group>
  )
}

function Blocks({ position }: { position: THREE.Vector3Tuple }) {
  const cols = [PALETTE.red, PALETTE.gold, PALETTE.greenSoft, '#8FB8C9']
  return (
    <group position={position}>
      {[
        [0, 0.045, 0, 0.2],
        [0.11, 0.045, 0.03, -0.3],
        [0.05, 0.135, 0.01, 0.6],
      ].map(([x, y, z, r], i) => (
        <RoundedBox key={i} args={[0.09, 0.09, 0.09]} radius={0.015} material={softClay(cols[i])} position={[x, y, z]} rotation={[0, r, 0]} castShadow />
      ))}
    </group>
  )
}

function Table({ position, size }: { position: THREE.Vector3Tuple; size: [number, number, number] }) {
  const [w, h, d] = size
  const wood = softClay('#A46F48', { rough: 0.75 })
  const legs = softClay('#7A4E33', { rough: 0.8 })
  return (
    <group position={position}>
      <RoundedBox args={[w, 0.1, d]} radius={0.04} material={wood} position={[0, h - 0.05, 0]} castShadow receiveShadow />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} material={legs} position={[(w / 2 - 0.12) * sx, (h - 0.1) / 2, (d / 2 - 0.12) * sz]} castShadow>
            <cylinderGeometry args={[0.05, 0.04, h - 0.1, 12]} />
          </mesh>
        )),
      )}
    </group>
  )
}

function PaintPots({ position }: { position: THREE.Vector3Tuple }) {
  return (
    <group position={position}>
      {[PALETTE.red, PALETTE.gold, '#8FB8C9'].map((c, i) => (
        <group key={c} position={[i * 0.11, 0, (i % 2) * 0.05]}>
          <mesh material={softClay('#E9DCCB')} position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.035, 0.08, 16]} />
          </mesh>
          <mesh material={softClay(c, { rough: 0.3 })} position={[0, 0.079, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.005, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function ToySack({ position }: { position: THREE.Vector3Tuple }) {
  const sack = softClay('#A8754F', { sheen: 0.4, rough: 0.9, normal: 0.2 })
  return (
    <group position={position}>
      <mesh
        geometry={softLathe('sack', [[0, 0], [0.38, 0.05], [0.46, 0.3], [0.38, 0.6], [0.26, 0.72], [0.3, 0.78], [0, 0.8]])}
        material={sack}
        castShadow
        receiveShadow
      />
      <mesh material={softClay(PALETTE.red)} position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.25, 0.025, 8, 28]} />
      </mesh>
      <Teddy position={[0.05, 0.62, 0.05]} rotation={[0.2, 0.4, 0.1]} scale={0.85} color="#C98F62" />
      <Gift size={[0.22, 0.18, 0.22]} color={PALETTE.greenSoft} position={[-0.17, 0.66, -0.05]} rotation={[0.3, 0.3, 0.2]} />
    </group>
  )
}

function Bell({ position }: { position: THREE.Vector3Tuple }) {
  const gold = softClay(PALETTE.gold, { rough: 0.35, sheen: 0.2 })
  return (
    <group position={position}>
      <mesh geometry={softLathe('bell', [[0, -0.02], [0.13, 0], [0.12, 0.05], [0.08, 0.15], [0.065, 0.22], [0, 0.24]])} material={gold} castShadow />
      <mesh geometry={sphere(0.035)} material={gold} position={[0, -0.03, 0]} />
      <mesh material={softClay(PALETTE.red)} position={[0, 0.27, 0]}>
        <torusGeometry args={[0.04, 0.014, 8, 16]} />
      </mesh>
      <mesh material={softClay(PALETTE.red)} position={[0.06, 0.25, 0.02]} rotation={[0, 0, -0.6]} scale={[1.3, 0.6, 0.5]}>
        <sphereGeometry args={[0.05, 12, 10]} />
      </mesh>
      <mesh material={softClay(PALETTE.red)} position={[-0.06, 0.25, 0.02]} rotation={[0, 0, 0.6]} scale={[1.3, 0.6, 0.5]}>
        <sphereGeometry args={[0.05, 12, 10]} />
      </mesh>
    </group>
  )
}

function Garland({ y, x0, x1, z }: { y: number; x0: number; x1: number; z: number }) {
  const leaf = softClay('#3F6A52', { sheen: 0.6, rough: 0.9, normal: 0.25 })
  const pts = useMemo(() => {
    const out: THREE.Vector3Tuple[] = []
    const n = 150
    const loops = 7
    for (let i = 0; i <= n; i++) {
      const t = i / n
      out.push([x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI * loops) ** 2 * 0.3, z])
    }
    return out
  }, [x0, x1, y, z])
  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={i} geometry={sphere(0.075, 12, 10)} material={leaf} position={p} scale={[1, 0.85, 0.8]} />
      ))}
      {pts
        .filter((_, i) => i % 21 === 10)
        .map((p, i) => (
          <group key={i} position={[p[0], p[1] - 0.12, p[2] + 0.05]}>
            <mesh geometry={sphere(0.07, 18, 14)} material={softClay(i % 2 ? PALETTE.gold : PALETTE.red, { rough: 0.35 })} castShadow />
          </group>
        ))}
    </group>
  )
}

function Fireplace({ x }: { x: number }) {
  const stone = useMemo(() => {
    const t = stoneTexture()
    t.repeat.set(2, 1.6)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })
  }, [])
  const flames = useRef<THREE.Mesh[]>([])
  const fireLight = useRef<THREE.PointLight>(null!)
  const coal = glow('#FF7A3A', 2.2)
  const f1 = glow('#FF9A45', 3.2)
  const f2 = glow('#FFD07A', 3.6)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.current.forEach((m, i) => {
      if (!m) return
      const k = 1 + 0.16 * Math.sin(t * (6 + i * 1.3) + i) + 0.08 * Math.sin(t * 13.7 + i * 2)
      m.scale.set(m.userData.s[0] * (1.05 - 0.05 * k), m.userData.s[1] * k, m.userData.s[2])
      m.position.x = m.userData.x + 0.02 * Math.sin(t * 4.1 + i * 1.7)
    })
    fireLight.current.intensity = 16 + 3 * Math.sin(t * 8.3) + 2 * Math.sin(t * 13.1) + 1.5 * Math.sin(t * 3.1)
  })
  const flameDefs = [
    { x: -0.18, s: [0.15, 0.32, 0.12], m: f1 },
    { x: 0.16, s: [0.14, 0.28, 0.12], m: f1 },
    { x: 0, s: [0.18, 0.42, 0.13], m: f1 },
    { x: -0.05, s: [0.09, 0.26, 0.09], m: f2 },
    { x: 0.08, s: [0.08, 0.2, 0.08], m: f2 },
  ]
  return (
    <group position={[x, 0, BACK + 0.32]}>
      {/* gövde */}
      <RoundedBox args={[2.1, 1.45, 0.62]} radius={0.12} smoothness={4} material={stone} position={[0, 0.72, 0]} castShadow receiveShadow />
      <RoundedBox args={[1.5, H - 1.45, 0.42]} radius={0.08} material={stone} position={[0, 1.45 + (H - 1.45) / 2, -0.1]} castShadow receiveShadow />
      {/* ocak ağzı */}
      <mesh material={matte('#2A1C17', 1)} position={[0, 0.5, 0.2]}>
        <boxGeometry args={[1.05, 0.78, 0.25]} />
      </mesh>
      <mesh material={matte('#2A1C17', 1)} position={[0, 0.89, 0.2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]}>
        <cylinderGeometry args={[0.525, 0.525, 0.25, 32, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>
      {/* odunlar ve köz */}
      {[-0.15, 0.15].map((ox) => (
        <mesh key={ox} geometry={capsule(0.06, 0.45)} material={softClay('#6E4630')} position={[ox, 0.2, 0.32]} rotation={[0, 0.3 * Math.sign(ox), Math.PI / 2]} castShadow />
      ))}
      <mesh geometry={sphere(0.3, 20, 10)} material={coal} position={[0, 0.14, 0.32]} scale={[1.1, 0.18, 0.5]} />
      {flameDefs.map((f, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) {
              el.userData = { s: f.s, x: f.x, noBatch: true }
              flames.current[i] = el
            }
          }}
          geometry={softLathe('flame', [[0, 0], [0.8, 0.25], [0.7, 0.6], [0.3, 1.0], [0, 1.4]], 20)}
          material={f.m}
          position={[f.x, 0.18, 0.34 - i * 0.01]}
          scale={f.s as THREE.Vector3Tuple}
        />
      ))}
      <pointLight ref={fireLight} color="#FF9A4A" intensity={16} distance={9} decay={1.6} position={[0, 0.7, 0.9]} />
      {/* raf (mantel) */}
      <RoundedBox args={[2.45, 0.13, 0.5]} radius={0.04} material={softClay('#7A4E33')} position={[0, 1.5, 0.1]} castShadow receiveShadow />
      <Stocking position={[-0.65, 1.46, 0.32]} color={PALETTE.red} />
      <Stocking position={[0, 1.46, 0.32]} color={PALETTE.greenSoft} />
      <Stocking position={[0.65, 1.46, 0.32]} color={PALETTE.redSoft} />
      {/* raf üstü: mumlar, mini hediye */}
      {[-0.95, 0.95].map((cx) => (
        <group key={cx} position={[cx, 1.57, 0.12]}>
          <mesh material={softClay(PALETTE.cream)} position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.2, 16]} />
          </mesh>
          <mesh geometry={softLathe('candleflame', [[0, 0], [0.6, 0.3], [0.3, 0.8], [0, 1.1]], 12)} material={f2} position={[0, 0.21, 0]} scale={0.05} />
        </group>
      ))}
      <Gift size={[0.18, 0.15, 0.18]} color={PALETTE.green} position={[0.45, 1.57, 0.08]} rotation={[0, 0.4, 0]} />
      {/* çelenk */}
      <group position={[0, 2.35, 0.13]}>
        <mesh material={softClay('#3F6A52', { sheen: 0.6, rough: 0.9, normal: 0.25 })} castShadow>
          <torusGeometry args={[0.3, 0.1, 16, 40]} />
        </mesh>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} geometry={sphere(0.04)} material={softClay(PALETTE.red, { rough: 0.35 })} position={[Math.cos(i * 0.785) * 0.3, Math.sin(i * 0.785) * 0.3, 0.08]} />
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} material={softClay(PALETTE.red)} position={[0.08 * s, -0.3, 0.1]} rotation={[0, 0, 0.5 * s]} scale={[1, 0.7, 0.5]}>
            <torusGeometry args={[0.07, 0.03, 10, 20]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Armchair({ position, rotation }: { position: THREE.Vector3Tuple; rotation: number }) {
  const velvet = softClay('#3F6A52', { sheen: 0.9, rough: 0.85, normal: 0.12 })
  const wood = softClay('#6E4630')
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[1.45, 0.38, 1.05]} radius={0.12} smoothness={4} material={velvet} position={[0, 0.25, 0]} castShadow receiveShadow />
      <mesh geometry={pillow('seat', 1.05, 0.18, 0.95, 0.5)} material={velvet} position={[0, 0.5, 0.05]} castShadow receiveShadow />
      <RoundedBox args={[1.45, 1.25, 0.3]} radius={0.14} smoothness={4} material={velvet} position={[0, 0.95, -0.42]} rotation={[-0.08, 0, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[0.24, 0.48, 1.0]} radius={0.1} material={velvet} position={[0.66 * s, 0.6, 0.02]} castShadow receiveShadow />
          <mesh geometry={capsule(0.15, 0.85)} material={velvet} position={[0.68 * s, 0.86, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        </group>
      ))}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} geometry={sphere(0.06)} material={wood} position={[0.6 * sx, 0.04, 0.42 * sz]} />
        )),
      )}
      {/* kırmızı ekose battaniye */}
      <RoundedBox args={[0.5, 0.06, 0.95]} radius={0.03} material={softClay(PALETTE.redSoft, { sheen: 0.8, rough: 0.9, normal: 0.2 })} position={[-0.6, 1.02, 0.02]} rotation={[0, 0, 0.25]} castShadow />
      {/* ayak taburesi */}
      <mesh geometry={pillow('pouf', 0.6, 0.22, 0.45, 0.6)} material={softClay(PALETTE.redSoft, { sheen: 0.7 })} position={[0, 0.13, 0.9]} castShadow receiveShadow />
    </group>
  )
}

function SideTable({ position }: { position: THREE.Vector3Tuple }) {
  const wood = softClay('#8C5B3B')
  return (
    <group position={position}>
      <mesh material={wood} position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.06, 32]} />
      </mesh>
      <mesh material={wood} position={[0, 0.31, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 0.6, 12]} />
      </mesh>
      <mesh material={wood} position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.22, 0.25, 0.04, 24]} />
      </mesh>
      {/* kakao fincanı */}
      <group position={[0.12, 0.65, 0.1]}>
        <mesh material={softClay(PALETTE.red)} position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.05, 0.12, 20]} />
        </mesh>
        <mesh material={softClay('#6B3F2A', { rough: 0.4 })} position={[0, 0.115, 0]}>
          <cylinderGeometry args={[0.052, 0.052, 0.01, 20]} />
        </mesh>
        <mesh material={softClay(PALETTE.red)} position={[0.065, 0.06, 0]}>
          <torusGeometry args={[0.03, 0.01, 8, 16]} />
        </mesh>
      </group>
      {/* kurabiye tabağı */}
      <mesh material={softClay(PALETTE.cream)} position={[-0.1, 0.66, -0.05]}>
        <cylinderGeometry args={[0.14, 0.11, 0.02, 24]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={softClay('#C98F5A')} position={[-0.1 + (i - 1) * 0.07, 0.68 + (i === 1 ? 0.012 : 0), -0.05 + (i % 2) * 0.04]} rotation={[0.1, 0, 0.1 * i]}>
          <cylinderGeometry args={[0.045, 0.045, 0.015, 16]} />
        </mesh>
      ))}
      {/* küçük lamba */}
      <group position={[-0.12, 0.65, 0.15]}>
        <mesh material={softClay(PALETTE.gold, { rough: 0.4 })} position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.015, 0.05, 0.3, 12]} />
        </mesh>
        <mesh material={glow('#FFD9A0', 1.1)} position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 0.16, 24, 1, true]} />
        </mesh>
      </group>
    </group>
  )
}

function PendantLamp({ position }: { position: THREE.Vector3Tuple }) {
  return (
    <group position={position}>
      <mesh material={matte('#3A2A26')} position={[0, (H - position[1]) / 2, 0]}>
        <cylinderGeometry args={[0.01, 0.01, H - position[1], 6]} />
      </mesh>
      <mesh material={softClay(PALETTE.green)} position={[0, 0.05, 0]} castShadow>
        <coneGeometry args={[0.32, 0.25, 32, 1, true]} />
      </mesh>
      <mesh geometry={sphere(0.09)} material={glow('#FFE2B0', 4)} position={[0, -0.05, 0]} />
      <pointLight color="#FFC27A" intensity={9} distance={7} decay={1.8} position={[0, -0.15, 0]} />
    </group>
  )
}

/** Soluklaşan ön duvar (dışarıdan görünen cephe) */
function FrontWall() {
  const group = useRef<THREE.Group>(null!)
  const mats = useMemo(() => {
    const ext = new THREE.MeshStandardMaterial({ map: woodPlanks(3, 2, '#9C6646'), roughness: 0.85, transparent: true })
    const trim = new THREE.MeshStandardMaterial({ color: PALETTE.cream, roughness: 0.8, transparent: true })
    const door = new THREE.MeshStandardMaterial({ color: PALETTE.red, roughness: 0.7, transparent: true })
    const pane = new THREE.MeshStandardMaterial({ color: '#FFD08A', emissive: '#FFB062', emissiveIntensity: 1.6, roughness: 0.5, transparent: true })
    const snow = new THREE.MeshStandardMaterial({ color: '#F4F8FA', roughness: 0.9, transparent: true })
    const green = new THREE.MeshStandardMaterial({ color: '#3F6A52', roughness: 0.9, transparent: true })
    return { ext, trim, door, pane, snow, green }
  }, [])
  useFrame(() => {
    const o = live.state.frontWall
    group.current.visible = o > 0.01
    Object.values(mats).forEach((m) => {
      m.opacity = o
      m.depthWrite = o > 0.98
    })
  })
  const z = FRONT
  const t = 0.22
  // [x0, x1, y0, y1] dolu parçalar (kapı ve pencere boşlukları hariç)
  const pieces: [number, number, number, number][] = [
    [-W, -4.0, 0, H],
    [-4.0, -2.6, 0, 1.0],
    [-4.0, -2.6, 2.3, H],
    [-2.6, -0.6, 0, H],
    [-0.6, 0.6, 2.25, H],
    [0.6, 2.6, 0, H],
    [2.6, 4.0, 0, 1.0],
    [2.6, 4.0, 2.3, H],
    [4.0, W, 0, H],
  ]
  return (
    <group ref={group}>
      {pieces.map(([x0, x1, y0, y1], i) => (
        <mesh key={i} material={mats.ext} position={[(x0 + x1) / 2, (y0 + y1) / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[x1 - x0, y1 - y0, t]} />
        </mesh>
      ))}
      {/* pencereler */}
      {[-3.3, 3.3].map((wx) => (
        <group key={wx} position={[wx, 1.65, z]}>
          <mesh material={mats.pane}>
            <boxGeometry args={[1.4, 1.3, 0.06]} />
          </mesh>
          <mesh material={mats.trim} position={[0, 0, 0.12]}>
            <boxGeometry args={[0.07, 1.3, 0.05]} />
          </mesh>
          <mesh material={mats.trim} position={[0, 0, 0.12]}>
            <boxGeometry args={[1.4, 0.07, 0.05]} />
          </mesh>
          {[
            [0, 0.69, 1.6, 0.1],
            [0, -0.69, 1.7, 0.12],
            [-0.74, 0, 0.1, 1.4],
            [0.74, 0, 0.1, 1.4],
          ].map(([x, y, w, h], i) => (
            <mesh key={i} material={mats.trim} position={[x, y, 0.13]}>
              <boxGeometry args={[w, h, 0.1]} />
            </mesh>
          ))}
          <mesh material={mats.snow} position={[0, -0.75, 0.2]} scale={[0.85, 0.09, 0.14]}>
            <sphereGeometry args={[1, 24, 12]} />
          </mesh>
        </group>
      ))}
      {/* kapı */}
      <group position={[0, 0, z + 0.02]}>
        <mesh material={mats.door} position={[0, 1.1, 0]}>
          <boxGeometry args={[1.2, 2.2, 0.12]} />
        </mesh>
        <mesh material={mats.door} position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.12, 32, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
        <mesh material={mats.green} position={[0, 1.75, 0.12]}>
          <torusGeometry args={[0.24, 0.08, 14, 32]} />
        </mesh>
        <mesh material={mats.trim} position={[0.4, 1.05, 0.1]}>
          <sphereGeometry args={[0.05, 12, 10]} />
        </mesh>
      </group>
    </group>
  )
}

function Roof() {
  const shingle = useMemo(() => new THREE.MeshStandardMaterial({ map: woodPlanks(4, 3, '#7A3E35'), roughness: 0.85 }), [])
  const under = softClay('#6E4630', { rough: 0.9 })
  const snow = softClay('#F4F8FA', { sheen: 0.6, rough: 0.95, normal: 0.1 })
  const len = Math.hypot(RIDGE_Y - H, FRONT + 0.5 - RIDGE_Z) + 0.3
  const lenB = Math.hypot(RIDGE_Y - H, RIDGE_Z - (BACK - 0.5)) + 0.3
  const gable = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(BACK - 0.0, H)
    s.lineTo(RIDGE_Z, RIDGE_Y - 0.05)
    s.lineTo(FRONT, H)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false })
    g.rotateY(-Math.PI / 2)
    return g
  }, [])
  const extWall = useMemo(() => new THREE.MeshStandardMaterial({ map: woodPlanks(2, 1, '#9C6646'), roughness: 0.85 }), [])
  // eğimli yüzey üzerindeki nokta
  const front = (u: number, off: number): [THREE.Vector3Tuple, number] => {
    const z = RIDGE_Z + (FRONT + 0.5 - RIDGE_Z) * u
    const y = RIDGE_Y - (RIDGE_Y - H) * u
    return [[0, y + off * Math.cos(PITCH), z + off * Math.sin(PITCH)], PITCH]
  }
  const [fp] = front(0.5, 0.1)
  return (
    <group>
      {[-W - 0.0, W + 0.22].map((x) => (
        <mesh key={x} geometry={gable} material={extWall} position={[x, 0, 0]} castShadow receiveShadow />
      ))}
      {/* ön eğim */}
      <group position={fp} rotation={[PITCH, 0, 0]}>
        <mesh material={shingle} castShadow receiveShadow>
          <boxGeometry args={[2 * W + 0.9, 0.18, len]} />
        </mesh>
        <mesh material={under} position={[0, -0.1, 0]}>
          <boxGeometry args={[2 * W + 0.85, 0.02, len - 0.05]} />
        </mesh>
        <mesh geometry={pillow('roofSnowF', 2 * W + 1.0, 0.22, len + 0.05, 0.6)} material={snow} position={[0, 0.17, 0]} castShadow receiveShadow />
      </group>
      {/* arka eğim */}
      <group position={[0, (RIDGE_Y + H) / 2 + 0.1, (RIDGE_Z + BACK - 0.5) / 2 - 0.05]} rotation={[-PITCH, 0, 0]}>
        <mesh material={shingle} castShadow receiveShadow>
          <boxGeometry args={[2 * W + 0.9, 0.18, lenB]} />
        </mesh>
        <mesh geometry={pillow('roofSnowB', 2 * W + 1.0, 0.22, lenB + 0.05, 0.6)} material={snow} position={[0, 0.17, 0]} castShadow receiveShadow />
      </group>
      {/* saçaktan sarkan kar */}
      {Array.from({ length: 26 }).map((_, i) => (
        <mesh key={i} geometry={sphere(0.16, 16, 12)} material={snow} position={[-W - 0.4 + i * ((2 * W + 0.8) / 25), H - 0.02, FRONT + 0.55]} scale={[1.3, 0.75 + ((i * 37) % 5) * 0.06, 1]} castShadow />
      ))}
      {/* buz sarkıtları */}
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i} material={softClay('#DDF0FA', { rough: 0.3 })} position={[-W + 0.3 + i * 0.7 + ((i * 13) % 3) * 0.1, H - 0.2 - ((i * 7) % 3) * 0.04, FRONT + 0.58]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.04, 0.22 + ((i * 7) % 3) * 0.08, 8]} />
        </mesh>
      ))}
      {/* baca */}
      <group position={[3.6, RIDGE_Y - 0.6, -2.3]}>
        <RoundedBox args={[0.8, 1.9, 0.8]} radius={0.06} material={useMemo(() => new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.9 }), [])} castShadow />
        <mesh geometry={pillow('chimSnow', 0.95, 0.18, 0.95, 0.9)} material={snow} position={[0, 0.98, 0]} castShadow />
      </group>
    </group>
  )
}

export function Workshop() {
  const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: woodPlanks(4, 2.2), roughness: 0.75 }), [])
  const paper = useMemo(() => new THREE.MeshStandardMaterial({ map: wallpaper(), roughness: 0.95 }), [])
  const paperSide = useMemo(() => {
    const t = wallpaper()
    t.repeat.set(1.6, 1.5)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })
  }, [])
  const wains = softClay('#8C5B3B', { rough: 0.8 })
  const extWall = useMemo(() => new THREE.MeshStandardMaterial({ map: woodPlanks(3, 2, '#9C6646'), roughness: 0.85 }), [])
  const beam = softClay('#6E4630', { rough: 0.85 })
  const rug = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }), [])
  const stoneBase = useMemo(() => {
    const t = stoneTexture()
    t.repeat.set(8, 0.5)
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })
  }, [])

  return (
    <group position={[0, 0.3, 0]}>
      {/* --- animasyonlu / dinamik öğeler (birleştirilmez) --- */}
      {ELVES.map((e, i) => (
        <ElfActor key={i} id={(['e1', 'e2', 'e3', 'e4'] as const)[i]} look={e.look} activity={e.activity}>
          {e.activity === 'wrap' && <Gift size={[0.28, 0.22, 0.26]} color={PALETTE.red} position={[0, 0.34, 0.3]} />}
        </ElfActor>
      ))}
      {/* Slayt 3 hikâye öğeleri */}
      <SantaDoor />
      <RopeBarrier />
      <RingingBell position={BELL_POS} />
      <SignalOrb from={[BELL_POS[0], BELL_POS[1] + 0.1, BELL_POS[2]]} to={[2.57, 1.78, -0.82]} />
      <LooseWheel />
      <Ledger />
      <SantaActor />
      <FrontWall />

      <StaticBatch>
      {/* taş temel ve zemin */}
      <mesh material={stoneBase} position={[0, -0.16, -0.5]} receiveShadow castShadow>
        <boxGeometry args={[2 * W + 0.7, 0.32, FRONT - BACK + 0.7]} />
      </mesh>
      <mesh material={floorMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, (FRONT + BACK) / 2]} receiveShadow>
        <planeGeometry args={[2 * W, FRONT - BACK]} />
      </mesh>

      {/* arka duvar: dış kabuk + iç tapet + lambri */}
      <mesh material={extWall} position={[0, H / 2, BACK - 0.12]} castShadow receiveShadow>
        <boxGeometry args={[2 * W + 0.44, H, 0.22]} />
      </mesh>
      <mesh material={paper} position={[0, H / 2, BACK + 0.001]} receiveShadow>
        <planeGeometry args={[2 * W, H]} />
      </mesh>
      <RoundedBox args={[2 * W, 1.0, 0.06]} radius={0.02} material={wains} position={[0, 0.5, BACK + 0.03]} receiveShadow />
      <RoundedBox args={[2 * W, 0.08, 0.1]} radius={0.02} material={wains} position={[0, 1.02, BACK + 0.05]} />
      {/* yan duvarlar */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={extWall} position={[(W + 0.11) * s, H / 2, (FRONT + BACK) / 2]} castShadow receiveShadow>
            <boxGeometry args={[0.22, H, FRONT - BACK + 0.0]} />
          </mesh>
          <mesh material={paperSide} position={[(W - 0.001) * s, H / 2, (FRONT + BACK) / 2]} rotation={[0, (-Math.PI / 2) * s, 0]} receiveShadow>
            <planeGeometry args={[FRONT - BACK, H]} />
          </mesh>
          <RoundedBox args={[0.06, 1.0, FRONT - BACK]} radius={0.02} material={wains} position={[(W - 0.03) * s, 0.5, (FRONT + BACK) / 2]} receiveShadow />
        </group>
      ))}
      {/* tavan kirişleri */}
      {[-1.8, 0.8].map((z) => (
        <RoundedBox key={z} args={[2 * W, 0.22, 0.22]} radius={0.04} material={beam} position={[0, H - 0.05, z]} castShadow />
      ))}

      {/* ara bölme + Noel Baba'nın kapı zili (ileriki slaytlar için) */}
      <mesh material={paper} position={[0.62, H / 2, -2.55]} castShadow receiveShadow>
        <boxGeometry args={[0.18, H, 2.1]} />
      </mesh>
      <RoundedBox args={[0.26, H, 0.26]} radius={0.05} material={beam} position={[0.62, H / 2, -1.45]} castShadow />
      <DoorFrame paper={paper} beam={beam} />

      <Garland y={3.05} x0={-W + 0.2} x1={W - 0.2} z={BACK + 0.12} />

      {/* ================= ELF ATÖLYESİ ================= */}
      <InteriorWindow position={[-1.95, 1.95, BACK + 0.02]} />
      <InteriorWindow position={[-W + 0.02, 1.95, -0.6]} rotation={[0, Math.PI / 2, 0]} w={1.0} />
      <Shelf x={-4.5} y={1.45} w={2.4} />
      <Shelf x={-4.5} y={2.2} w={2.4} />
      <Teddy position={[-5.3, 1.49, BACK + 0.3]} scale={0.9} />
      <Drum position={[-4.75, 1.49, BACK + 0.3]} />
      <Gift size={[0.26, 0.22, 0.24]} color={PALETTE.greenSoft} position={[-4.25, 1.49, BACK + 0.3]} rotation={[0, 0.2, 0]} />
      <Gift size={[0.2, 0.28, 0.2]} color={PALETTE.red} ribbon={PALETTE.cream} position={[-3.8, 1.49, BACK + 0.3]} />
      <ToySoldier position={[-5.4, 2.24, BACK + 0.3]} />
      <ToySoldier position={[-5.15, 2.24, BACK + 0.3]} color={PALETTE.green} />
      <ToySoldier position={[-4.9, 2.24, BACK + 0.3]} />
      <ToyTrain position={[-4.1, 2.24, BACK + 0.3]} scale={0.8} />
      <Teddy position={[-3.55, 2.24, BACK + 0.3]} scale={0.75} color="#D9A47A" />

      <Table position={[-3.05, 0, -0.75]} size={[2.7, 0.42, 0.95]} />
      <ToyTrain position={[-3.75, 0.42, -0.98]} rotation={[0, 0.15, 0]} />
      <Blocks position={[-3.1, 0.42, -0.45]} />
      <Teddy position={[-2.38, 0.42, -1.0]} unfinished rotation={[0, 0.25, 0]} scale={0.8} />
      <PaintPots position={[-2.0, 0.42, -0.95]} />
      <Gift size={[0.32, 0.22, 0.28]} color={PALETTE.gold} ribbon={PALETTE.red} position={[-1.95, 0.42, -0.42]} rotation={[0, -0.3, 0]} />
      <mesh material={softClay(PALETTE.red, { rough: 0.5 })} position={[-3.9, 0.46, -0.45]} rotation={[Math.PI / 2, 0, 0.3]}>
        <torusGeometry args={[0.07, 0.035, 10, 20]} />
      </mesh>
      <PendantLamp position={[-3.05, 2.45, -0.75]} />


      <ToySack position={[-5.35, 0, -1.6]} />
      <Gift size={[0.5, 0.4, 0.5]} color={PALETTE.red} position={[-5.3, 0, 0.6]} rotation={[0, 0.3, 0]} />
      <Gift size={[0.36, 0.3, 0.36]} color={PALETTE.greenSoft} ribbon={PALETTE.cream} position={[-5.25, 0.4, 0.6]} rotation={[0, -0.2, 0]} />
      <Gift size={[0.34, 0.28, 0.4]} color={PALETTE.gold} ribbon={PALETTE.red} position={[-4.6, 0, 0.9]} rotation={[0, 0.7, 0]} />

      {/* ================= NOEL BABA'NIN ODASI ================= */}
      <mesh material={rug} rotation={[-Math.PI / 2, 0, 0]} position={[2.6, 0.006, -0.7]} receiveShadow>
        <circleGeometry args={[1.55, 64]} />
      </mesh>
      <InteriorWindow position={[1.55, 1.95, BACK + 0.02]} w={0.9} />
      <Fireplace x={3.75} />
      <Armchair position={[2.55, 0, -0.95]} rotation={0.25} />
      <SideTable position={[1.25, 0, -0.15]} />
      <XmasTree position={[5.15, 0, -0.75]} scale={0.92} />
      <Gift size={[0.4, 0.3, 0.36]} color={PALETTE.red} position={[4.6, 0, -0.05]} rotation={[0, 0.4, 0]} />
      <Gift size={[0.3, 0.36, 0.3]} color={PALETTE.cream} ribbon={PALETTE.red} position={[5.25, 0, 0.1]} rotation={[0, -0.3, 0]} />
      <Gift size={[0.34, 0.24, 0.3]} color={PALETTE.greenSoft} ribbon={PALETTE.gold} position={[5.6, 0, -0.1]} rotation={[0, 0.2, 0]} />
      <Gift size={[0.22, 0.2, 0.22]} color={PALETTE.gold} ribbon={PALETTE.green} position={[4.95, 0, 0.35]} rotation={[0, 0.9, 0]} />

      {/* sıcak genel dolgu ışığı */}
      <pointLight color="#FFD6A0" intensity={7} distance={14} decay={1.4} position={[0, 2.9, 1.2]} />

      <Roof />
      <StringLights from={[-W - 0.3, H - 0.12, FRONT + 0.62]} to={[W + 0.3, H - 0.12, FRONT + 0.62]} count={36} sag={0.14} />

      {/* giriş: basamak ve fenerler */}
      <RoundedBox args={[1.8, 0.16, 0.7]} radius={0.05} material={stoneBase} position={[0, -0.22, FRONT + 0.5]} receiveShadow castShadow />
      <Lantern position={[-0.95, -0.3, FRONT + 0.6]} light />
      <Lantern position={[0.95, -0.3, FRONT + 0.6]} light={false} />
      </StaticBatch>
    </group>
  )
}

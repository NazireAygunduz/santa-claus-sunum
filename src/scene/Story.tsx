import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { Elf, type ElfActivity, type ElfDriver, type ElfLook } from './Elf'
import { ELF_ROUTES, SANTA_ROUTE, elfCount as elfCountOf, samplePath } from './elfRoutes'
import { Santa, type SantaPose } from './Santa'
import { Sleigh } from './Village'
import { DEER_ROUTES, SLEIGH, TEAM_SPOTS, deerCount as deerCountOf } from './Herd'
import { softLathe, sphere } from './geo'
import { PALETTE, softClay } from './materials'

/*
 * Hikâye öğeleri — hepsi sahne durumundaki `anim` kanallarından sürülür,
 * dolayısıyla ileri/geri/duraklat her zaman tutarlıdır.
 * Koordinatlar: atölye iç koordinatı (zemin y = 0).
 */

const easeOutBack = (x: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/** "?" baloncuğu dokusu */
function useQuestionTexture() {
  return useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const c = cv.getContext('2d')!
    c.fillStyle = '#FFF4E5'
    c.beginPath()
    c.arc(64, 60, 50, 0, Math.PI * 2)
    c.fill()
    c.beginPath()
    c.moveTo(48, 100)
    c.lineTo(64, 124)
    c.lineTo(72, 100)
    c.fill()
    c.font = '700 78px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#A83F44'
    c.fillText('?', 64, 64)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

/**
 * Rotayı izleyen elf. `anim['<id>.r']` rota konumu, `anim['<id>.face']` ifade,
 * `anim['q.<id>']` başın üstündeki soru işareti.
 */
export function ElfActor({ id, look, activity, children }: { id: keyof typeof ELF_ROUTES; look: ElfLook; activity: ElfActivity; children?: ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  const q = useRef<THREE.Sprite>(null!)
  const driver = useRef<ElfDriver>({ face: 0, walk: 0, phase: 0, working: true }).current
  const prev = useRef(-1)
  const qTex = useQuestionTexture()
  const route = ELF_ROUTES[id]

  useFrame(({ clock }, dt) => {
    const a = live.state.anim
    if (a['sim.on']) {
      // canlı simülasyon: konum doğrudan simülasyondan
      group.current.visible = true
      group.current.position.set(a[`${id}.px`] ?? 0, 0, a[`${id}.pz`] ?? 0)
      group.current.rotation.y = a[`${id}.yaw`] ?? 0
      driver.walk = THREE.MathUtils.damp(driver.walk, a[`${id}.mv`] ? 1 : 0, 14, dt)
      driver.phase = (a[`${id}.dist`] ?? 0) * 9
      driver.working = !!a[`${id}.work`]
      driver.face = Math.round(a[`${id}.face`] ?? 0)
      prev.current = -1
    } else {
    const r = a[`${id}.r`] ?? 0
    const p = samplePath(route, r)
    const node = p.node
    group.current.visible = !(node && node.tag === 'spawn')
    group.current.position.set(p.x, 0, p.z)
    group.current.rotation.y = p.yaw
    const moving = Math.abs(r - prev.current) > 1e-5 && prev.current >= 0
    prev.current = r
    driver.walk = THREE.MathUtils.damp(driver.walk, moving ? 1 : 0, 14, dt)
    driver.phase = p.dist * 9
    driver.working = !!node && node.tag === 'work'
    driver.face = Math.round(a[`${id}.face`] ?? 0)
    }

    const qv = a[`q.${id}`] ?? 0
    q.current.visible = qv > 0.001
    const s = 0.32 * easeOutBack(clamp01(qv))
    q.current.scale.set(s, s, s)
    q.current.position.y = 1.5 + 0.03 * Math.sin(clock.elapsedTime * 3)
  }, -4)

  return (
    <group ref={group}>
      <Elf look={look} activity={activity} driver={driver}>
        {children}
      </Elf>
      <sprite ref={q} position={[0.18, 1.5, 0]}>
        <spriteMaterial map={qTex} transparent depthWrite={false} />
      </sprite>
    </group>
  )
}

// ---------------------------------------------------------------------------

/** Noel Baba'nın kapısı — elfler kapıya yaklaştıkça açılır (rotalardan türetilir). */
export const DOOR = { x: 0.62, z0: -1.45, z1: -0.35, h: 1.85 }
const INSIDE = new THREE.Vector2(1.0, -0.92)

export function SantaDoor() {
  const panel = useRef<THREE.Group>(null!)
  const wood = softClay('#9A5B3A', { rough: 0.75 })
  const dark = softClay('#6E4630')
  const gold = softClay(PALETTE.gold, { rough: 0.35 })
  const w = DOOR.z1 - DOOR.z0
  useFrame(() => {
    const a = live.state.anim
    let open = 0
    for (const id of Object.keys(ELF_ROUTES) as (keyof typeof ELF_ROUTES)[]) {
      const p = a['sim.on'] ? { x: a[`${id}.px`] ?? 0, z: a[`${id}.pz`] ?? 0 } : samplePath(ELF_ROUTES[id], a[`${id}.r`] ?? 0)
      const d = Math.hypot(p.x - INSIDE.x, p.z - INSIDE.y)
      open = Math.max(open, THREE.MathUtils.smoothstep(0.75 - d, 0, 0.4))
    }
    panel.current.rotation.y = open * Math.PI * 0.48
  })
  return (
    <group position={[DOOR.x, 0, DOOR.z0]}>
      {/* menteşe tarafı: z0; kapı +z yönünde uzanır, odaya (+x) doğru açılır */}
      <group ref={panel}>
        <RoundedBox args={[0.08, DOOR.h, w - 0.04]} radius={0.03} material={wood} position={[0, DOOR.h / 2, w / 2]} castShadow receiveShadow />
        {[0.45, 1.05, 1.6].map((y) => (
          <RoundedBox key={y} args={[0.1, 0.07, w - 0.1]} radius={0.02} material={dark} position={[0, y, w / 2]} />
        ))}
        {/* yuvarlak pencere */}
        <mesh material={softClay(PALETTE.amber, { rough: 0.4 })} position={[-0.045, 1.35, w / 2]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.15, 24]} />
        </mesh>
        <mesh material={dark} position={[-0.05, 1.35, w / 2]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.15, 0.025, 8, 24]} />
        </mesh>
        <mesh geometry={sphere(0.04, 12, 8)} material={gold} position={[-0.07, 0.95, w - 0.14]} />
        {/* kapı süsü: minik çelenk */}
        <mesh material={softClay('#3F6A52', { sheen: 0.6 })} position={[-0.06, 1.72, w / 2]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.1, 0.035, 10, 20]} />
        </mesh>
      </group>
    </group>
  )
}

/** Kapı kasası: ikinci dikme + üst kiriş + kapı üstü duvar (statik) */
export function DoorFrame({ paper, beam }: { paper: THREE.Material; beam: THREE.Material }) {
  const H = 3.4
  const mid = (DOOR.z0 + DOOR.z1) / 2
  return (
    <group>
      <RoundedBox args={[0.26, H, 0.2]} radius={0.05} material={beam} position={[DOOR.x, H / 2, DOOR.z1 + 0.06]} castShadow />
      <RoundedBox args={[0.24, 0.18, DOOR.z1 - DOOR.z0 + 0.2]} radius={0.04} material={beam} position={[DOOR.x, DOOR.h + 0.09, mid]} castShadow />
      <mesh material={paper} position={[DOOR.x, (DOOR.h + 0.18 + H) / 2, mid]} castShadow receiveShadow>
        <boxGeometry args={[0.18, H - DOOR.h - 0.18, DOOR.z1 - DOOR.z0]} />
      </mesh>
    </group>
  )
}

/** Kırmızı kadife ip bariyer — elfTex'in görsel karşılığı (1 = grup dolu, kapalı) */
export function RopeBarrier() {
  const A = new THREE.Vector3(-0.92, 0.55, -1.55)
  const B = new THREE.Vector3(-0.92, 0.55, 0.3)
  // ip direklerine özel materyal (elfTex anlatımında parlar)
  const gold = useMemo(() => (softClay(PALETTE.gold, { rough: 0.35 }) as THREE.MeshPhysicalMaterial).clone(), [])
  const rope = useRef<THREE.Mesh>(null!)
  const hook = useRef<THREE.Mesh>(null!)
  const { geo, total } = useMemo(() => {
    const pts = Array.from({ length: 24 }, (_, i) => {
      const t = i / 23
      return A.clone().lerp(B, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * 0.16, 0))
    })
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.045, 8, false)
    return { geo: g, total: g.index!.count }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useFrame(({ clock }) => {
    const g = live.state.anim['rope.glow'] ?? 0
    const k = g > 0 && g < 1 ? Math.sin(g * Math.PI) : 0
    gold.emissive.set('#FFB84D')
    gold.emissiveIntensity = k * (1.2 + 0.4 * Math.sin(clock.elapsedTime * 8))
    const v = clamp01(live.state.anim.rope ?? 0)
    rope.current.visible = v > 0.01
    const segs = Math.floor(48 * v)
    geo.setDrawRange(0, Math.min(total, segs * 8 * 6))
    // ipin ucundaki kanca
    const t = segs / 48
    hook.current.visible = v > 0.01
    hook.current.position.copy(A.clone().lerp(B, t)).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * 0.16, 0))
  })
  return (
    <group>
      {[A, B].map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh material={gold} position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 0.6, 12]} />
          </mesh>
          <mesh material={gold} position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.13, 0.15, 0.04, 20]} />
          </mesh>
          <mesh geometry={sphere(0.06, 14, 10)} material={gold} position={[0, 0.62, 0]} castShadow />
        </group>
      ))}
      <mesh ref={rope} geometry={geo} material={softClay(PALETTE.red, { sheen: 0.9, rough: 0.8 })} castShadow />
      <mesh ref={hook} geometry={sphere(0.045, 10, 8)} material={gold} />
    </group>
  )
}

/** Noel Baba'nın zili — `anim.bell` 0→1 çalma animasyonu (sallanma + parıltı) */
export function RingingBell({ position }: { position: THREE.Vector3Tuple }) {
  const g = useRef<THREE.Group>(null!)
  const halo = useRef<THREE.Mesh>(null!)
  const gold = softClay(PALETTE.gold, { rough: 0.35, sheen: 0.2 })
  const haloMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#FFD98A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  )
  useFrame(() => {
    const p = clamp01(live.state.anim.bell ?? 0)
    const ringing = p > 0 && p < 1
    g.current.rotation.x = ringing ? Math.sin(p * Math.PI * 8) * (1 - p) * 0.6 : 0
    haloMat.opacity = ringing ? Math.sin(p * Math.PI) * 0.75 : 0
    halo.current.visible = ringing
    halo.current.scale.setScalar(0.25 + p * 0.35)
  })
  return (
    <group position={position}>
      <mesh ref={halo} material={haloMat} position={[0, 0.1, 0.05]}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      {/* askı noktası üstte: sallanma buradan */}
      <group position={[0, 0.27, 0]}>
        <group ref={g}>
          <group position={[0, -0.27, 0]}>
            <mesh geometry={softLathe('bell', [[0, -0.02], [0.13, 0], [0.12, 0.05], [0.08, 0.15], [0.065, 0.22], [0, 0.24]])} material={gold} castShadow />
            <mesh geometry={sphere(0.035)} material={gold} position={[0, -0.03, 0]} />
          </group>
        </group>
      </group>
      <mesh material={softClay(PALETTE.red)} position={[0, 0.27, 0]}>
        <torusGeometry args={[0.04, 0.014, 8, 16]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={softClay(PALETTE.red)} position={[0.06 * s, 0.25, 0.02]} rotation={[0, 0, -0.6 * s]} scale={[1.3, 0.6, 0.5]}>
          <sphereGeometry args={[0.05, 12, 10]} />
        </mesh>
      ))}
    </group>
  )
}

/** Zilden Noel Baba'ya giden sıcak altın sinyal — `anim.signal` 0→1 */
export function SignalOrb({ from, to, channel = 'signal', lift = 0.75 }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple; channel?: string; lift?: number }) {
  const N = 7
  const parts = useRef<THREE.Mesh[]>([])
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const c = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, lift, 0.35))
    return new THREE.QuadraticBezierCurve3(a, c, b)
  }, [from, to])
  const mats = useMemo(
    () =>
      Array.from({ length: N }, (_, i) =>
        new THREE.MeshStandardMaterial({ color: '#FFD98A', emissive: '#FFC25A', emissiveIntensity: 4 - i * 0.45, transparent: true, opacity: 1 - i * 0.12 }),
      ),
    [],
  )
  useFrame(({ clock }) => {
    const v = live.state.anim[channel] ?? 0
    const active = v > 0.001 && v < 0.999
    parts.current.forEach((m, i) => {
      if (!m) return
      const t = v - i * 0.035
      m.visible = active && t > 0
      if (!m.visible) return
      m.position.copy(curve.getPoint(clamp01(t)))
      const pulse = 1 + 0.15 * Math.sin(clock.elapsedTime * 18)
      m.scale.setScalar((i === 0 ? 0.11 * pulse : 0.07 * (1 - i / N)) + 0.01)
    })
  })
  return (
    <group>
      {mats.map((m, i) => (
        <mesh key={i} ref={(el) => void (parts.current[i] = el!)} geometry={sphere(1, 16, 12)} material={m} />
      ))}
    </group>
  )
}

/** Bozulan oyuncak için küçük işaret: trenden düşen tekerlek (dekoratif) */
export function LooseWheel() {
  const m = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    const v = clamp01(live.state.anim['q.e1'] ?? 0)
    m.current.visible = v > 0.01
    m.current.position.set(-3.45 + v * 0.18, 0.47, -0.82 + v * 0.1)
    m.current.rotation.set(Math.PI / 2, 0, v * 4)
  })
  return (
    <mesh ref={m} material={softClay(PALETTE.gold, { rough: 0.4 })} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 0.03, 20]} />
    </mesh>
  )
}


/** Rotayı izleyen Noel Baba: `anim['santa.r']`. Oturma noktalarında oturur, arada yürür. */
export function SantaActor() {
  const group = useRef<THREE.Group>(null!)
  const pose = useRef<SantaPose>({ sit: 1, walk: 0, phase: 0 }).current
  const prev = useRef(-1)
  const sitIdx = SANTA_ROUTE.map((n, i) => (n.tag === 'sit' ? i : -1)).filter((i) => i >= 0)
  useFrame((_, dt) => {
    const r = live.state.anim['santa.r'] ?? 0
    const p = samplePath(SANTA_ROUTE, r)
    group.current.position.set(p.x, p.y, p.z)
    group.current.rotation.y = p.yaw
    pose.sit = Math.max(0, ...sitIdx.map((i) => 1 - Math.min(1, Math.abs(r - i) * 1.6)))
    const moving = prev.current >= 0 && Math.abs(r - prev.current) > 1e-5
    prev.current = r
    pose.walk = THREE.MathUtils.damp(pose.walk, moving && pose.sit < 0.5 ? 1 : 0, 12, dt)
    pose.phase = p.dist * 6
  }, -4)
  return (
    <group ref={group}>
      <Santa pose={pose} />
    </group>
  )
}

/**
 * Kızak (dünya koordinatı). `anim['sleigh.ready']` 0→1: Noel Baba kızağı hazırlar
 * (fenerler yanar, hediye çuvalı belirir, ışıltı). `anim.hitch` ilerledikçe koşum kayışları uzar.
 */
export function SleighActor() {
  const lampMats = useMemo(
    () => [0, 1].map(() => new THREE.MeshStandardMaterial({ color: '#FFE2A8', emissive: '#FFB75A', emissiveIntensity: 0 })),
    [],
  )
  const sack = useRef<THREE.Mesh>(null!)
  const sparkles = useRef<THREE.Mesh[]>([])
  const straps = useRef<THREE.Mesh[]>([])
  const sparkleMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#FFE3A0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  )
  const gold = softClay(PALETTE.gold, { rough: 0.35 })
  const frontX = 1.25
  const leadX = TEAM_SPOTS[8].x - SLEIGH.pos[0] - 0.2
  useFrame(({ clock }) => {
    const a = live.state.anim
    const ready = clamp01(a['sleigh.ready'] ?? 0)
    lampMats.forEach((m) => (m.emissiveIntensity = ready * (2.4 + 0.3 * Math.sin(clock.elapsedTime * 6))))
    const sv = easeOutBack(clamp01((ready - 0.3) / 0.5))
    sack.current.visible = sv > 0.001
    sack.current.scale.set(0.42 * sv, 0.4 * sv, 0.38 * sv)
    // hazırlanma ışıltısı: kızağın etrafında yükselen kıvılcımlar
    const burst = ready > 0 && ready < 1 ? Math.sin(ready * Math.PI) : 0
    sparkles.current.forEach((m, i) => {
      if (!m) return
      m.visible = burst > 0.01
      const ang = (i / sparkles.current.length) * Math.PI * 2 + ready * 4
      const rad = 1.0 + ready * 0.6
      m.position.set(Math.cos(ang) * rad * 1.2, 0.4 + ready * 1.4 + (i % 3) * 0.15, Math.sin(ang) * rad * 0.7)
      m.scale.setScalar(0.05 * burst)
    })
    sparkleMat.opacity = burst
    // koşum: son geyik yerine yaklaştıkça kayışlar öne doğru uzar
    const h = clamp01(((a.hitch ?? 0) - 0.55) / 0.4)
    straps.current.forEach((m) => {
      if (!m) return
      m.visible = h > 0.001
      m.scale.x = Math.max(0.001, h)
    })
  })
  return (
    <group position={SLEIGH.pos} rotation={[0, SLEIGH.rot, 0]}>
      <Sleigh position={[0, 0, 0]} rotation={0} />
      {/* ön fenerler */}
      {[-0.5, 0.5].map((z, i) => (
        <group key={z} position={[0.55, 0.95, z]}>
          <mesh material={softClay('#3E3A36', { rough: 0.5 })} position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.25, 8]} />
          </mesh>
          <mesh material={lampMats[i]} position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.08, 16, 12]} />
          </mesh>
          <mesh material={gold} position={[0, 0.16, 0]}>
            <coneGeometry args={[0.09, 0.08, 12]} />
          </mesh>
        </group>
      ))}
      {/* hediye çuvalı (arkada) */}
      <mesh ref={sack} geometry={sphere(1, 24, 16)} material={softClay('#A8754F', { sheen: 0.5, rough: 0.9, normal: 0.25 })} position={[-1.05, 1.0, 0]} castShadow />
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} ref={(el) => void (sparkles.current[i] = el!)} geometry={sphere(1, 8, 6)} material={sparkleMat} />
      ))}
      {/* koşum kayışları (kızaktan öncü geyiğe) */}
      {[-0.42, 0.42].map((z, i) => (
        <group key={z} ref={(el) => void (straps.current[i] = el as unknown as THREE.Mesh)} position={[frontX, 0.62, z * 0.6]}>
          <mesh material={softClay(PALETTE.red, { sheen: 0.6 })} position={[(leadX - frontX) / 2, 0, 0]}>
            <boxGeometry args={[leadX - frontX, 0.04, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/**
 * reindeerSem.signal(9): Noel Baba'dan (kızakta) her geyiğe AYRI bir altın kıvılcım.
 * `anim.sig9` 0→1, kıvılcımlar kademeli çıkar. Hedef: geyiğin ağıldaki yeri.
 */
export function NineSignals({ from }: { from: THREE.Vector3Tuple }) {
  const parts = useRef<THREE.Mesh[]>([])
  const curves = useMemo(
    () =>
      DEER_ROUTES.map((r) => {
        const a = new THREE.Vector3(...from)
        const b = new THREE.Vector3(r[2].x, 1.25, r[2].z)
        const c = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 2.2, 0))
        return new THREE.QuadraticBezierCurve3(a, c, b)
      }),
    [from],
  )
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFD98A', emissive: '#FFC25A', emissiveIntensity: 4 }), [])
  useFrame(() => {
    const v = live.state.anim.sig9 ?? 0
    parts.current.forEach((m, i) => {
      if (!m) return
      const t = clamp01((v - i * 0.055) / 0.5)
      m.visible = t > 0.001 && t < 0.999
      if (m.visible) m.position.copy(curves[i].getPoint(t))
    })
  })
  return (
    <group>
      {curves.map((_, i) => (
        <mesh key={i} ref={(el) => void (parts.current[i] = el!)} geometry={sphere(0.2, 16, 12)} material={mat} />
      ))}
    </group>
  )
}

/**
 * Sayaç tahtası + asma kilit (mutex'in hikâyedeki karşılığı).
 * Tahta, ortak sayaçları (elves, reindeer) gösterir; kilit bu sayaçları korur.
 *   anim.ledger: 0–1 görünme   anim.lock: 1 = kilit açık (mutex = 1, serbest), 0 = kilitli
 */
export function Ledger() {
  const group = useRef<THREE.Group>(null!)
  const shackle = useRef<THREE.Group>(null!)
  const glowRing = useRef<THREE.Mesh>(null!)
  const last = useRef('')
  const { tex, cv } = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = 512
    cv.height = 384
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    return { tex, cv }
  }, [])
  const draw = (elves: number, reindeer: number) => {
    const c = cv.getContext('2d')!
    c.fillStyle = '#2F4A3C'
    c.fillRect(0, 0, 512, 384)
    c.globalAlpha = 0.08
    for (let i = 0; i < 40; i++) {
      c.fillStyle = '#fff'
      c.fillRect(Math.random() * 512, Math.random() * 384, 60, 2)
    }
    c.globalAlpha = 1
    c.fillStyle = '#FFF4E5'
    c.font = '600 44px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.fillText('SAYAÇLAR', 256, 66)
    c.font = '700 62px "JetBrains Mono", Consolas, monospace'
    c.textAlign = 'left'
    c.fillStyle = '#B8E0C8'
    c.fillText(`elves    = ${elves}`, 44, 178)
    c.fillStyle = '#F2D2A9'
    c.fillText(`reindeer = ${reindeer}`, 44, 290)
    tex.needsUpdate = true
  }
  const wood = softClay('#7A4E33')
  const gold = softClay(PALETTE.gold, { rough: 0.35, sheen: 0.2 })
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#FFD98A', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  )
  useFrame(({ clock }) => {
    const s = live.state
    const v = clamp01(s.anim.ledger ?? 0)
    group.current.visible = v > 0.001
    if (!group.current.visible) return
    group.current.scale.setScalar(Math.max(0.001, easeOutBack(v)))
    const key = `${elfCountOf(s.anim)}|${deerCountOf(s)}`
    if (key !== last.current) {
      last.current = key
      const [e, r] = key.split('|').map(Number)
      draw(e, r)
    }
    const open = clamp01(s.anim.lock ?? 0)
    shackle.current.position.y = 0.1 + open * 0.07
    shackle.current.rotation.y = open * 0.9
    // kilit vurgusu (açılıp kapanırken)
    // kilit vurgusu: lock.fx her kilit hareketinde 1 artar; kesirli kısım = parıltı ilerlemesi
    const f = (s.anim['lock.fx'] ?? 0) % 1
    ringMat.opacity = f > 0.001 ? Math.sin(f * Math.PI) * 0.45 : 0
    glowRing.current.scale.setScalar(0.12 + 0.03 * Math.sin(clock.elapsedTime * 6))
  })
  return (
    <group ref={group} position={[-0.3, 1.95, -3.47]} visible={false}>
      <RoundedBox args={[1.12, 0.88, 0.06]} radius={0.03} material={wood} castShadow />
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[1.0, 0.76]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* asma kilit */}
      <group position={[0.68, -0.36, 0.1]}>
        <RoundedBox args={[0.2, 0.18, 0.08]} radius={0.04} material={gold} castShadow />
        <mesh geometry={sphere(0.022, 10, 8)} material={softClay('#3A2A26')} position={[0, -0.01, 0.042]} />
        <group ref={shackle} position={[0, 0.1, 0]}>
          <mesh material={softClay('#B9B4AE', { rough: 0.35 })} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.065, 0.018, 10, 24, Math.PI]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={softClay('#B9B4AE', { rough: 0.35 })} position={[0.065 * s, -0.03, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.06, 10]} />
            </mesh>
          ))}
        </group>
        <mesh ref={glowRing} material={ringMat} position={[0, 0.03, 0.02]}>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
      </group>
    </group>
  )
}

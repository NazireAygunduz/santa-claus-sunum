import { RoundedBox } from '@react-three/drei'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { capsule, pineTier, sphere } from './geo'
import { PALETTE, glow, matte, softClay } from './materials'

type G = ThreeElements['group']

/** Kurdeleli hediye paketi */
export function Gift({ size = [0.4, 0.3, 0.4], color = PALETTE.red, ribbon = PALETTE.gold, ...p }: { size?: [number, number, number]; color?: string; ribbon?: string } & G) {
  const [w, h, d] = size
  const box = softClay(color, { sheen: 0.25 })
  const rib = softClay(ribbon, { rough: 0.45, sheen: 0.4 })
  const r = Math.min(w, d) * 0.12
  return (
    <group {...p}>
      <RoundedBox args={[w, h, d]} radius={Math.min(w, h, d) * 0.12} smoothness={4} material={box} position={[0, h / 2, 0]} castShadow receiveShadow />
      <RoundedBox args={[w * 1.02, h * 1.02, d * 0.16]} radius={0.01} material={rib} position={[0, h / 2, 0]} />
      <RoundedBox args={[w * 0.16, h * 1.02, d * 1.02]} radius={0.01} material={rib} position={[0, h / 2, 0]} />
      {[-1, 1].map((s) => (
        <mesh key={s} material={rib} position={[s * r * 0.9, h + r * 0.55, 0]} rotation={[0, 0, s * 0.5]} scale={[1, 0.7, 0.5]} castShadow>
          <torusGeometry args={[r, r * 0.38, 10, 20]} />
        </mesh>
      ))}
      <mesh geometry={sphere(r * 0.45)} material={rib} position={[0, h + r * 0.3, 0]} />
    </group>
  )
}

/** Gece manzaralı pencere dokusu (kar, uzak tepeler) */
function useNightPane() {
  return useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = 256
    cv.height = 320
    const c = cv.getContext('2d')!
    const g = c.createLinearGradient(0, 0, 0, 320)
    g.addColorStop(0, '#2E4466')
    g.addColorStop(0.65, '#6E8DB3')
    g.addColorStop(1, '#BFD6E6')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#E8F2F7'
    c.beginPath()
    c.moveTo(0, 250)
    c.quadraticCurveTo(80, 205, 150, 240)
    c.quadraticCurveTo(210, 270, 256, 230)
    c.lineTo(256, 320)
    c.lineTo(0, 320)
    c.fill()
    c.fillStyle = '#5E7E9C'
    for (const [x, y, s] of [[40, 238, 26], [200, 236, 32], [120, 246, 18]]) {
      c.beginPath()
      c.moveTo(x, y - s * 2)
      c.lineTo(x + s * 0.7, y)
      c.lineTo(x - s * 0.7, y)
      c.fill()
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.5})`
      c.beginPath()
      c.arc(Math.random() * 256, Math.random() * 240, 1 + Math.random() * 2.4, 0, Math.PI * 2)
      c.fill()
    }
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

/** İç mekân penceresi: ahşap çerçeve, gece manzarası, karlı pervaz */
export function InteriorWindow({ w = 1.1, h = 1.3, ...p }: { w?: number; h?: number } & G) {
  const pane = useNightPane()
  const wood = softClay('#7A4E33', { rough: 0.8 })
  const paneMat = useMemo(() => new THREE.MeshBasicMaterial({ map: pane, toneMapped: true, color: '#dfe8ff' }), [pane])
  const t = 0.09
  return (
    <group {...p}>
      <mesh material={paneMat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <RoundedBox args={[w + t * 2, t, 0.12]} radius={0.03} material={wood} position={[0, h / 2 + t / 2, 0.04]} castShadow />
      <RoundedBox args={[w + t * 2.6, t * 1.2, 0.22]} radius={0.03} material={wood} position={[0, -h / 2 - t / 2, 0.08]} castShadow receiveShadow />
      <RoundedBox args={[t, h, 0.12]} radius={0.03} material={wood} position={[-w / 2 - t / 2, 0, 0.04]} castShadow />
      <RoundedBox args={[t, h, 0.12]} radius={0.03} material={wood} position={[w / 2 + t / 2, 0, 0.04]} castShadow />
      <RoundedBox args={[0.05, h, 0.06]} radius={0.02} material={wood} position={[0, 0, 0.02]} />
      <RoundedBox args={[w, 0.05, 0.06]} radius={0.02} material={wood} position={[0, 0.1, 0.02]} />
      {/* camın altında biriken kar */}
      <mesh geometry={sphere(1)} material={softClay('#F4F8FA', { sheen: 0.6 })} position={[0, -h / 2 + 0.02, 0.01]} scale={[w * 0.48, 0.06, 0.03]} />
    </group>
  )
}

/** Oyuncak tren lokomotifi */
export function ToyTrain(p: G) {
  const red = softClay(PALETTE.red)
  const green = softClay(PALETTE.greenSoft)
  const gold = softClay(PALETTE.gold, { rough: 0.4 })
  const dark = softClay('#3A2A26')
  return (
    <group {...p}>
      <mesh geometry={capsule(0.075, 0.2)} material={green} rotation={[0, 0, Math.PI / 2]} position={[0.05, 0.13, 0]} castShadow />
      <RoundedBox args={[0.17, 0.2, 0.17]} radius={0.03} material={red} position={[-0.13, 0.16, 0]} castShadow />
      <RoundedBox args={[0.22, 0.03, 0.22]} radius={0.012} material={dark} position={[-0.13, 0.275, 0]} />
      <mesh material={dark} position={[0.12, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.025, 0.1, 16]} />
      </mesh>
      <mesh geometry={sphere(0.025)} material={gold} position={[0.2, 0.13, 0]} />
      {[-0.15, -0.02, 0.11].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}${s}`} material={s > 0 ? gold : red} position={[x, 0.05, 0.085 * s]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.03, 20]} />
          </mesh>
        )),
      )}
      <RoundedBox args={[0.42, 0.04, 0.12]} radius={0.015} material={red} position={[-0.02, 0.07, 0]} />
    </group>
  )
}

/** Oyuncak ayıcık (opsiyonel olarak yarım: kolu eksik) */
export function Teddy({ unfinished = false, color = '#B07A52', ...p }: { unfinished?: boolean; color?: string } & G) {
  const fur = softClay(color, { sheen: 0.7, rough: 0.9, normal: 0.2 })
  const light = softClay('#E6C7A2', { sheen: 0.5 })
  const ink = softClay(PALETTE.ink, { rough: 0.3 })
  return (
    <group {...p}>
      <mesh geometry={sphere(0.13)} material={fur} position={[0, 0.13, 0]} scale={[1, 1.1, 0.9]} castShadow />
      <mesh geometry={sphere(0.075)} material={light} position={[0, 0.12, 0.09]} scale={[1, 1.1, 0.5]} />
      <mesh geometry={sphere(0.1)} material={fur} position={[0, 0.32, 0]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={sphere(0.04)} material={fur} position={[0.075 * s, 0.41, -0.01]} castShadow />
          <mesh geometry={sphere(0.05)} material={fur} position={[0.08 * s, 0.04, 0.06]} scale={[1, 0.8, 1.2]} castShadow />
          <mesh geometry={sphere(0.013)} material={ink} position={[0.038 * s, 0.34, 0.09]} />
          {!(unfinished && s > 0) && <mesh geometry={capsule(0.035, 0.08)} material={fur} position={[0.13 * s, 0.17, 0.03]} rotation={[0.4, 0, 0.5 * s]} castShadow />}
        </group>
      ))}
      <mesh geometry={sphere(0.04)} material={light} position={[0, 0.3, 0.085]} scale={[1, 0.8, 0.7]} />
      <mesh geometry={sphere(0.014)} material={ink} position={[0, 0.315, 0.11]} />
      {unfinished && (
        <mesh geometry={capsule(0.035, 0.08)} material={fur} position={[0.27, 0.035, 0.08]} rotation={[0, 0.4, Math.PI / 2]} castShadow />
      )}
    </group>
  )
}

/** Örgü çorap (şömineye asılı) */
export function Stocking({ color = PALETTE.red, ...p }: { color?: string } & G) {
  const body = softClay(color, { sheen: 0.6, rough: 0.9, normal: 0.2 })
  const cuff = softClay(PALETTE.cream, { sheen: 0.8, rough: 0.9, normal: 0.2 })
  return (
    <group {...p}>
      <mesh geometry={capsule(0.075, 0.24)} material={body} position={[0, -0.2, 0]} castShadow />
      <mesh geometry={capsule(0.075, 0.09)} material={body} position={[0.07, -0.36, 0]} rotation={[0, 0, Math.PI / 2]} castShadow />
      <RoundedBox args={[0.19, 0.09, 0.17]} radius={0.04} material={cuff} position={[0, -0.03, 0]} castShadow />
    </group>
  )
}

/** Fener: ahşap/metal çerçeve, içte titreyen sıcak ışık */
export function Lantern({ light = false, ...p }: { light?: boolean } & G) {
  const frame = softClay('#3E3A36', { rough: 0.5 })
  const ref = useRef<THREE.PointLight>(null)
  const seed = useMemo(() => Math.random() * 10, [])
  useFrame(({ clock }) => {
    if (ref.current) ref.current.intensity = 3.2 + Math.sin(clock.elapsedTime * 7 + seed) * 0.25 + Math.sin(clock.elapsedTime * 13 + seed) * 0.15
  })
  return (
    <group {...p}>
      <RoundedBox args={[0.2, 0.03, 0.2]} radius={0.01} material={frame} position={[0, 0, 0]} />
      <mesh material={glow('#FFC678', 2.6)} position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.22, 16]} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} material={frame} position={[0.085 * sx, 0.13, 0.085 * sz]}>
            <boxGeometry args={[0.02, 0.26, 0.02]} />
          </mesh>
        )),
      )}
      <mesh material={frame} position={[0, 0.29, 0]}>
        <coneGeometry args={[0.14, 0.1, 4]} />
      </mesh>
      <mesh material={frame} position={[0, 0.36, 0]}>
        <torusGeometry args={[0.035, 0.008, 6, 16]} />
      </mesh>
      {light && <pointLight ref={ref} color="#FFB86B" intensity={3.2} distance={4} decay={2} position={[0, 0.15, 0]} />}
    </group>
  )
}

/** Yumuşak çam ağacı (karlı ya da süslü) */
export function Pine({ snowy = true, scale = 1, tint = PALETTE.green, shadow = true, ...p }: { snowy?: boolean; tint?: string; shadow?: boolean } & G) {
  const leaf = softClay(tint, { sheen: 0.35 })
  const snow = softClay('#F4F8FA', { sheen: 0.6 })
  const trunk = softClay(PALETTE.gingerDark)
  const tiers: [number, number, number][] = [
    [0.95, 1.1, 0.35],
    [0.75, 0.95, 0.95],
    [0.52, 0.8, 1.5],
    [0.3, 0.6, 2.0],
  ]
  return (
    <group {...p} scale={scale}>
      <mesh material={trunk} position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.45, 12]} />
      </mesh>
      {tiers.map(([r, h, y], i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh geometry={pineTier(`t${i}`, r, h)} material={leaf} castShadow={shadow} receiveShadow />
          {snowy && <mesh geometry={pineTier(`s${i}`, r * 0.82, h * 0.62)} material={snow} position={[0, h * 0.4, 0]} castShadow={shadow} />}
        </group>
      ))}
    </group>
  )
}

/** Yıldız şekli (ağaç tepesi) */
export function Star({ size = 0.18, ...p }: { size?: number } & G) {
  const geom = useMemo(() => {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? size * 0.45 : size
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: size * 0.25, bevelEnabled: true, bevelSize: size * 0.12, bevelThickness: size * 0.12, bevelSegments: 4 })
    g.center()
    return g
  }, [size])
  return <mesh {...(p as object)} geometry={geom} material={glow(PALETTE.gold, 1.6)} castShadow />
}

/** Işıklı Noel ağacı (iç mekân) */
export function XmasTree(p: G) {
  const ornaments = useMemo(() => {
    const out: { pos: THREE.Vector3Tuple; color: string; r: number }[] = []
    const cols = [PALETTE.red, PALETTE.gold, PALETTE.cream, '#C2585A', '#8FB8C9']
    let k = 0
    for (const [y, r] of [[0.65, 0.78], [1.15, 0.62], [1.62, 0.44], [2.02, 0.26]] as const) {
      const n = Math.round(r * 11)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + y
        out.push({ pos: [Math.cos(a) * r, y, Math.sin(a) * r], color: cols[k++ % cols.length], r: 0.055 + (k % 3) * 0.01 })
      }
    }
    return out
  }, [])
  const bulbs = useMemo(() => {
    const out: THREE.Vector3Tuple[] = []
    for (let i = 0; i < 46; i++) {
      const t = i / 46
      const y = 0.45 + t * 1.75
      const r = 0.9 * (1 - t) + 0.1
      const a = t * Math.PI * 2 * 4.2
      out.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
    return out
  }, [])
  const bulbMats = useMemo(() => ['#FFD89A', '#FFB36B', '#FFE9C4'].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.5 })), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    bulbMats.forEach((m, i) => (m.emissiveIntensity = 1.6 + 1.2 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1))))
  })
  return (
    <group {...p}>
      <Pine snowy={false} tint="#3F6A52" />
      {ornaments.map((o, i) => (
        <mesh key={i} geometry={sphere(o.r, 20, 14)} material={softClay(o.color, { rough: 0.35, sheen: 0.3 })} position={o.pos} castShadow />
      ))}
      {bulbs.map((b, i) => (
        <mesh key={i} geometry={sphere(0.026, 10, 8)} material={bulbMats[i % 3]} position={b} />
      ))}
      <Star position={[0, 2.62, 0]} size={0.17} />
      <pointLight color="#FFC98A" intensity={2.5} distance={3} decay={2} position={[0, 1.4, 0.6]} />
      {/* saksı */}
      <mesh material={softClay(PALETTE.red)} position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.26, 0.36, 28]} />
      </mesh>
      <mesh material={softClay(PALETTE.gold, { rough: 0.4 })} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.025, 8, 32]} />
      </mesh>
    </group>
  )
}

/** Saçak boyunca göz kırpan Noel ışıkları */
export function StringLights({ from, to, count = 24, sag = 0.18, ...p }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple; count?: number; sag?: number } & G) {
  const cols = [PALETTE.red, PALETTE.gold, '#7FB08F', PALETTE.cream]
  const mats = useMemo(() => cols.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2 })), [])
  const pts = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    return Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count
      const v = a.clone().lerp(b, t)
      v.y -= Math.sin(t * Math.PI * Math.max(1, Math.round(count / 6))) ** 2 * sag
      return v
    })
  }, [from, to, count, sag])
  const wire = useMemo(() => new THREE.CatmullRomCurve3(pts), [pts])
  useFrame(({ clock }) => {
    mats.forEach((m, i) => (m.emissiveIntensity = 1.4 + 1.3 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.1 + i * 1.7))))
  })
  return (
    <group {...p}>
      <mesh material={matte('#2B3A2F', 0.6)}>
        <tubeGeometry args={[wire, count * 4, 0.008, 6, false]} />
      </mesh>
      {pts.map((v, i) => (
        <mesh key={i} geometry={sphere(0.045, 12, 10)} material={mats[i % mats.length]} position={[v.x, v.y - 0.04, v.z]} scale={[1, 1.35, 1]} />
      ))}
    </group>
  )
}

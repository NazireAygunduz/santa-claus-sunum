import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { arc, capsule, floppyHat, softLathe, sphere } from './geo'
import { PALETTE, eyeMat, glow, matte, softClay } from './materials'
import { live } from '../engine/runtime'

/** İki nokta arasında kapsül uzuv */
export function Limb({ from, to, r, mat }: { from: THREE.Vector3Tuple; to: THREE.Vector3Tuple; r: number; mat: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const d = b.clone().sub(a)
    const len = d.length()
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    return { pos: a.add(b).multiplyScalar(0.5), quat, len }
  }, [from, to])
  return <mesh geometry={capsule(r, Math.max(0.001, len))} material={mat} position={pos} quaternion={quat} castShadow receiveShadow />
}

/** "Zzz" sprite dokusu */
function useZTexture() {
  return useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const c = cv.getContext('2d')!
    c.font = '700 96px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 10
    c.strokeStyle = 'rgba(58,42,38,0.35)'
    c.strokeText('z', 64, 68)
    c.fillStyle = '#FFF4E5'
    c.fillText('z', 64, 68)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

const BODY: [number, number][] = [
  [0, 0], [0.44, 0.04], [0.57, 0.26], [0.56, 0.5], [0.46, 0.74], [0.3, 0.88], [0, 0.93],
]

/**
 * Noel Baba — oturarak uyuyan poz.
 * Orijin: oturma minderinin üst yüzeyi. Ortam animasyonları: nefes, baş sallanması,
 * sakal kıpırtısı, horlama baloncuğu ve "z" harfleri.
 */
/** Dışarıdan sürülen duruş: sit 1 = oturuyor, 0 = ayakta; walk = yürüme miktarı; phase = adım fazı */
export interface SantaPose {
  sit: number
  walk: number
  phase: number
}

export function Santa({ pose, ...props }: { pose?: SantaPose } & ThreeElements['group']) {
  const body = useRef<THREE.Group>(null!)
  const hips = useRef<THREE.Group[]>([])
  const knees = useRef<THREE.Group[]>([])
  const torso = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const beard = useRef<THREE.Group>(null!)
  const bubble = useRef<THREE.Mesh>(null!)
  const zs = useRef<THREE.Sprite[]>([])
  const arms = useRef<THREE.Group[]>([])
  const closedEyes = useRef<THREE.Mesh[]>([])
  const openEyes = useRef<THREE.Group[]>([])
  const browsRef = useRef<THREE.Mesh[]>([])
  const zTex = useZTexture()

  const red = softClay(PALETTE.red)
  const fur = softClay(PALETTE.cream, { sheen: 0.8, rough: 0.9, normal: 0.18 })
  const skin = softClay(PALETTE.skin, { sheen: 0.3 })
  const blush = softClay(PALETTE.blush, { sheen: 0.2 })
  const boot = softClay('#5B3A29', { rough: 0.6 })
  const belt = softClay('#3A2A26', { rough: 0.5 })
  const gold = matte(PALETTE.gold, 0.35)
  const bubbleMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#dff3ff',
        transparent: true,
        opacity: 0.45,
        roughness: 0.05,
        transmission: 0,
        clearcoat: 1,
      }),
    [],
  )

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // uyanıklık (hikâye kanalı): 0 uyuyor → 1 uyanık. Önce gözler, sonra baş, sonra gerinme.
    const w = live.state.anim['santa.wake'] ?? 0
    const awake = THREE.MathUtils.smoothstep(w, 0.15, 0.45)
    const lift = THREE.MathUtils.smoothstep(w, 0.3, 0.6)
    const stretch = w > 0 && w < 1 ? Math.sin(Math.PI * Math.min(1, Math.max(0, (w - 0.45) / 0.5))) : 0
    const period = 3.8 - 1.2 * awake
    const breath = Math.sin((t / period) * Math.PI * 2) // uyku nefesi ~3.8 sn
    torso.current.scale.set(1 + 0.03 * breath, 1 + 0.018 * breath + 0.04 * stretch, 1 + 0.035 * breath)
    head.current.position.y = 0.94 + 0.018 * breath + 0.05 * lift + 0.05 * stretch
    head.current.rotation.x = THREE.MathUtils.lerp(0.06 + 0.03 * Math.sin((t / 3.8) * Math.PI * 2 - 0.6), -0.1, lift) - 0.15 * stretch
    head.current.rotation.z = THREE.MathUtils.lerp(0.1 + 0.02 * Math.sin(t * 0.37), 0.04 * Math.sin(t * 0.8), lift)
    closedEyes.current.forEach((e) => e && (e.scale.y = Math.max(0.001, 1 - awake)))
    // uyanıkken ara sıra göz kırpma
    const bp = (t % 3.4) / 3.4
    const blink = bp > 0.95 ? 1 - Math.sin(((bp - 0.95) / 0.05) * Math.PI) * 0.9 : 1
    openEyes.current.forEach((e) => e && (e.scale.y = Math.max(0.001, awake * blink)))
    browsRef.current.forEach((b) => b && (b.position.y = 0.33 + 0.04 * awake + 0.03 * stretch))
    // kollar: uykuda karnın üstünde; uyanırken gerinme; uyanıkken anlatma jesti
    arms.current.forEach((g, i) => {
      if (!g) return
      const s = i === 0 ? -1 : 1
      const talk = w >= 1 ? 0.18 + 0.12 * Math.sin(t * 2.2 + i * 1.3) : 0
      g.rotation.z = s * (3.0 * stretch + talk)
      g.rotation.x = -0.35 * stretch - 0.2 * talk
    })
    beard.current.rotation.x = 0.03 * Math.sin((t / 3.8) * Math.PI * 2 + 0.8)

    // duruş: otur ↔ ayakta, yürürken paytak paytak (waddle)
    const sit = pose ? pose.sit : 1
    const walkAmt = pose ? pose.walk : 0
    const ph = pose ? pose.phase : 0
    const stand = 1 - sit
    hips.current.forEach((h, i) => {
      if (!h) return
      const sw = Math.sin(ph + (i ? Math.PI : 0)) * 0.45 * walkAmt
      h.rotation.x = (Math.PI / 2) * stand + sw
      h.scale.setScalar(1 - 0.3 * stand)
    })
    knees.current.forEach((k, i) => {
      if (!k) return
      const bend = Math.max(0, Math.sin(ph + (i ? Math.PI : 0))) * 0.5 * walkAmt
      k.rotation.x = (-Math.PI / 2) * stand + bend
    })
    body.current.rotation.z = Math.sin(ph) * 0.09 * walkAmt
    body.current.position.y = Math.abs(Math.cos(ph)) * 0.04 * walkAmt
    if (walkAmt > 0.01)
      arms.current.forEach((g, i) => {
        if (!g) return
        g.rotation.x += Math.sin(ph + (i ? 0 : Math.PI)) * 0.25 * walkAmt
      })

    // horlama baloncuğu: nefes verirken büyür, sonra "pop"
    const cyc = (t % 7.6) / 7.6
    const s = cyc < 0.8 ? Math.sin((cyc / 0.8) * Math.PI * 0.5) * 0.11 : cyc < 0.84 ? 0.13 : 0
    bubble.current.scale.setScalar(Math.max(0.0001, s * (1 - awake)))

    // yükselen z harfleri
    zs.current.forEach((z, i) => {
      if (!z) return
      const p = ((t * 0.22 + i / 3) % 1 + 1) % 1
      z.position.set(-0.35 - p * 0.35 + Math.sin(p * 6 + i) * 0.06, 1.55 + p * 0.9, 0.1)
      const sc = 0.12 + p * 0.14
      z.scale.set(sc, sc, sc)
      ;(z.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.95 * (1 - awake)
    })
  })

  return (
    <group {...props}>
     <group ref={body}>
      {/* Bacaklar: kalça → diz hiyerarşisi (oturur / ayakta / yürür) */}
      {[-1, 1].map((s, i) => (
        <group key={s} ref={(el) => void (hips.current[i] = el!)} position={[0.2 * s, 0.14, 0.15]}>
          <Limb from={[0, 0, 0]} to={[0.03 * s, -0.01, 0.41]} r={0.125} mat={red} />
          <group ref={(el) => void (knees.current[i] = el!)} position={[0.03 * s, -0.04, 0.43]}>
            <Limb from={[0, 0, 0]} to={[0.02 * s, -0.38, 0.06]} r={0.105} mat={red} />
            <mesh geometry={sphere(0.15)} material={fur} position={[0.03 * s, -0.37, 0.08]} scale={[1.15, 0.45, 1.15]} castShadow />
            <mesh geometry={sphere(0.15)} material={boot} position={[0.04 * s, -0.52, 0.16]} scale={[1, 0.72, 1.45]} castShadow receiveShadow />
          </group>
        </group>
      ))}

      {/* Gövde (nefes alır) */}
      <group ref={torso}>
        <mesh geometry={softLathe('santaBody', BODY)} material={red} castShadow receiveShadow />
        <mesh material={fur} position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.46, 0.075, 16, 48]} />
        </mesh>
        <mesh material={belt} position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]}>
          <torusGeometry args={[0.555, 0.055, 12, 48]} />
        </mesh>
        <mesh material={gold} position={[0, 0.34, 0.6]}>
          <boxGeometry args={[0.18, 0.14, 0.05]} />
        </mesh>
        <mesh material={belt} position={[0, 0.34, 0.628]}>
          <boxGeometry args={[0.1, 0.07, 0.02]} />
        </mesh>
        <Limb from={[0, 0.1, 0.5]} to={[0, 0.26, 0.56]} r={0.06} mat={fur} />

        {/* Kollar karnın üzerinde kavuşur */}
        {[-1, 1].map((s, i) => (
          <group key={s} ref={(el) => void (arms.current[i] = el!)} position={[0.46 * s, 0.7, 0.02]}>
            <group position={[-0.46 * s, -0.7, -0.02]}>
              <Limb from={[0.46 * s, 0.7, 0.02]} to={[0.48 * s, 0.42, 0.28]} r={0.125} mat={red} />
              <Limb from={[0.47 * s, 0.4, 0.3]} to={[0.16 * s, 0.44, 0.56]} r={0.115} mat={red} />
              <mesh material={fur} position={[0.2 * s, 0.44, 0.53]} rotation={[0, 0.9 * s, 0]} scale={[1, 1, 0.8]}>
                <torusGeometry args={[0.1, 0.045, 12, 28]} />
              </mesh>
              <mesh geometry={sphere(0.1)} material={skin} position={[0.1 * s, 0.45, 0.6]} scale={[1, 0.85, 0.9]} castShadow />
            </group>
          </group>
        ))}
      </group>

      {/* Baş */}
      <group ref={head} position={[0, 0.94, 0.04]}>
        <mesh geometry={sphere(0.32)} material={skin} position={[0, 0.2, 0]} castShadow />
        {/* Yanaklar ve burun */}
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={sphere(0.085)} material={blush} position={[0.17 * s, 0.12, 0.25]} scale={[1, 0.75, 0.5]} />
        ))}
        <mesh geometry={sphere(0.075)} material={softClay('#EFA38F', { sheen: 0.25 })} position={[0, 0.16, 0.32]} />
        {/* Kapalı gözler ‿ */}
        {[-1, 1].map((s, i) => (
          <mesh key={s} ref={(el) => void (closedEyes.current[i] = el!)} geometry={arc(0.045, 0.012, Math.PI * 0.9)} material={eyeMat()} position={[0.11 * s, 0.23, 0.295]} rotation={[-0.15, 0.3 * s, 0]} />
        ))}
        {/* Açık gözler (uyanınca) */}
        {[-1, 1].map((s, i) => (
          <group key={s} ref={(el) => void (openEyes.current[i] = el!)} position={[0.11 * s, 0.235, 0.29]} rotation={[0, 0.3 * s, 0]} scale={[1, 0.001, 1]}>
            <mesh geometry={sphere(0.042, 18, 12)} material={eyeMat()} scale={[1, 1.2, 0.55]} />
            <mesh geometry={sphere(0.012, 8, 6)} material={glow('#ffffff', 1.2)} position={[0.014, 0.02, 0.022]} />
          </group>
        ))}
        {/* Kaşlar */}
        {[-1, 1].map((s, i) => (
          <mesh key={s} ref={(el) => void (browsRef.current[i] = el!)} geometry={capsule(0.028, 0.08)} material={fur} position={[0.12 * s, 0.33, 0.28]} rotation={[0, 0, (Math.PI / 2) * s - 0.25 * s]} />
        ))}
        {/* Sakal ve bıyık */}
        <group ref={beard} position={[0, 0.1, 0.05]}>
          <mesh geometry={sphere(0.3)} material={fur} position={[0, -0.17, 0.1]} scale={[1.08, 0.92, 0.7]} castShadow />
          <mesh geometry={sphere(0.22)} material={fur} position={[0, -0.36, 0.16]} scale={[1, 1.05, 0.72]} castShadow />
          <mesh geometry={sphere(0.12)} material={fur} position={[0, -0.52, 0.18]} scale={[1, 1, 0.8]} castShadow />
          {[-1, 1].map((s) => (
            <mesh key={s} geometry={sphere(0.1)} material={fur} position={[0.095 * s, -0.01, 0.27]} rotation={[0, 0, -0.3 * s]} scale={[1.35, 0.62, 0.75]} castShadow />
          ))}
        </group>
        {/* Şapka */}
        <group position={[0, 0.43, -0.05]} rotation={[-0.32, 0, 0.14]}>
          <mesh geometry={floppyHat('santa', 0.3, 0.55, -0.32, 0.18)} material={red} castShadow />
          <mesh material={fur} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.3, 0.075, 16, 48]} />
          </mesh>
          <mesh geometry={sphere(0.09)} material={fur} position={[-0.32, 0.37, 0]} castShadow />
        </group>
        {/* Horlama baloncuğu */}
        <mesh ref={bubble} geometry={sphere(1)} material={bubbleMat} position={[0.13, 0.08, 0.4]} />
      </group>

     </group>
      {/* Zzz */}
      {[0, 1, 2].map((i) => (
        <sprite key={i} ref={(el) => void (zs.current[i] = el!)}>
          <spriteMaterial map={zTex} transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  )
}

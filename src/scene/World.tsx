import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, TiltShift2, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { PerformanceMonitor } from '@react-three/drei'
import { useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { EngineTicker, live } from '../engine/runtime'
import { Moon, Sky, SnowGround, Snowfall, Village } from './Village'
import { Workshop } from './Workshop'
import { Herd } from './Herd'
import { DreamBubbles } from './DreamBubbles'
import { NineSignals, SignalOrb, SleighActor } from './Story'
import { barnToWorld } from './Herd'
import { SplitPanels } from './SplitPanels'
import { SignalPaths } from './SignalPaths'

/**
 * Performans: çok küçük parçalar (göz, düğme, boncuk, boynuz ucu…) gölge haritasına
 * çizilmez — gölgeleri görünmez ama her karede ayrı çizim maliyeti getirir.
 * Ölçüm (Intel UHD): dokuz geyikli sahnede 21 → 30 FPS.
 */
function ShadowPrune() {
  const { scene } = useThree()
  const done = useRef(false)
  useFrame(() => {
    if (done.current || !live.ready) return
    done.current = true
    const s = new THREE.Vector3()
    let n = 0
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || !m.castShadow) return
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
      m.getWorldScale(s)
      if (m.geometry.boundingSphere!.radius * Math.max(s.x, s.y, s.z) < 0.12) {
        m.castShadow = false
        n++
      }
    })
    console.info('[performans] gölgesi kapatılan küçük parça:', n)
  })
  return null
}

/** Bölünmüş ekranda tilt-shift bulanıklığını kapatır (paneller net kalsın). */
function TiltControl({ target }: { target: { current: unknown } }) {
  useFrame(() => {
    const eff = target.current as { uniforms?: Map<string, { value: number }> } | null
    const u = eff?.uniforms?.get('blur')
    if (u) u.value = 0.06 * (1 - Math.min(1, Math.max(live.state.ui.split ?? 0, live.state.ui.codeSplit ?? 0) * 2))
  })
  return null
}

/** Kamera: sahne durumundan konum/hedef alır; bekleme anında çok hafif "nefes" salınımı. */
function CameraRig() {
  const { camera, size } = useThree()
  const offset = useRef('')
  const sway = useRef(0)
  const target = useRef(new THREE.Vector3())
  useFrame(({ clock }, dt) => {
    const s = live.state
    // salınım yalnızca adım tamamlanınca yumuşakça devreye girer
    sway.current = THREE.MathUtils.damp(sway.current, live.settled ? s.sway : 0, 1.5, dt)
    const t = clock.elapsedTime
    const k = sway.current
    camera.position.set(
      s.camPos[0] + Math.sin(t * 0.21) * 0.06 * k,
      s.camPos[1] + Math.sin(t * 0.17 + 1) * 0.035 * k,
      s.camPos[2] + Math.cos(t * 0.13) * 0.04 * k,
    )
    target.current.set(...s.camTarget)
    camera.lookAt(target.current)
    const pc = camera as THREE.PerspectiveCamera
    // Kod düzeni (Slayt 7+): 3D görüntü sağ tarafa kayar (lens kaydırma, sahne bozulmaz)
    const cs = s.ui.codeSplit ?? 0
    const shift = cs * cs * (3 - 2 * cs) * 0.2
    const key = `${shift.toFixed(4)}|${size.width}x${size.height}`
    if (key !== offset.current) {
      offset.current = key
      if (shift < 1e-4) pc.clearViewOffset()
      else pc.setViewOffset(size.width, size.height, -shift * size.width, 0, size.width, size.height)
    }
    if (Math.abs(pc.fov - s.fov) > 1e-3) {
      pc.fov = s.fov
      pc.updateProjectionMatrix()
    }
  })
  return null
}

/**
 * Ay ışığı. Gölge kamerası sabit tüm köyü değil, kameranın baktığı bölgeyi
 * kapsar (boyutu kamera mesafesiyle ölçeklenir): daha az gölge çizimi ve
 * yakın çekimlerde daha net gölge.
 */
const MOON_DIR = new THREE.Vector3(-18, 26, 14).normalize()
function Lights() {
  const light = useRef<THREE.DirectionalLight>(null!)
  const focus = useRef(new THREE.Vector3())
  useFrame(() => {
    const s = live.state
    focus.current.set(...s.camTarget)
    // bölünmüş ekranda gölge kutusu her üç bölgeyi de kapsar
    const split = s.ui.split ?? 0
    const dist = Math.hypot(s.camPos[0] - s.camTarget[0], s.camPos[1] - s.camTarget[1], s.camPos[2] - s.camTarget[2])
    let half = THREE.MathUtils.clamp(dist * 0.75, 7, 26)
    if (split > 0.01) {
      focus.current.set(6.5, 0.5, 3)
      half = 13
    }
    const l = light.current
    l.position.copy(focus.current).addScaledVector(MOON_DIR, 40)
    l.target.position.copy(focus.current)
    l.target.updateMatrixWorld()
    const cam = l.shadow.camera
    if (Math.abs(cam.right - half) > 0.01) {
      cam.left = -half
      cam.right = half
      cam.top = half
      cam.bottom = -half
      cam.updateProjectionMatrix()
    }
  })
  return (
    <>
      <hemisphereLight args={['#8EA8D8', '#E8D2BE', 0.6]} />
      <ambientLight intensity={0.12} color="#C8D6F0" />
      <directionalLight
        ref={light}
        color="#B8CCFF"
        intensity={1.1}
        position={[-18, 26, 14]}
        castShadow={quality.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={8}
        shadow-camera-near={1}
        shadow-camera-far={90}
      />
    </>
  )
}

/** Kalite bayrakları: ?fx=0 (post-process kapalı), ?ao=0, ?shadows=0, ?tilt=0 */
const Q = new URLSearchParams(location.search)
export const quality = {
  fx: Q.get('fx') !== '0',
  ao: Q.get('ao') !== '0',
  tilt: Q.get('tilt') !== '0',
  shadows: Q.get('shadows') !== '0',
}

/**
 * Uyarlanabilir kalite: kare hızı düşük kalırsa önce AO kapanır, sonra
 * çözünürlük 1x'e iner. (Entegre GPU'lu sunum bilgisayarları için.)
 */
function useAdaptiveQuality() {
  const [level, setLevel] = useState(0)
  const setDpr = useThree((s) => s.setDpr)
  const decline = () =>
    setLevel((l) => {
      const n = Math.min(2, l + 1)
      if (n >= 2) setDpr(1)
      if (n !== l) console.info('[kalite] seviye düşürüldü →', n)
      return n
    })
  return { level, decline }
}

/** Yükleme (shader derleme) bitene kadar çocukları bağlamaz. */
function WhenReady({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState(false)
  useFrame(() => {
    if (!ok && live.ready) setOk(true)
  })
  return ok ? <>{children}</> : null
}

export function World() {
  const { level, decline } = useAdaptiveQuality()
  const ao = quality.ao && level < 1
  const tilt = useRef<any>(null) // eslint-disable-line @typescript-eslint/no-explicit-any
  return (
    <>
      <WhenReady>
        <PerformanceMonitor bounds={() => [42, 58]} flipflops={3} onDecline={decline} />
      </WhenReady>
      <EngineTicker />
      <CameraRig />
      <ShadowPrune />
      <SplitPanels />
      <TiltControl target={tilt} />
      <fogExp2 attach="fog" args={['#6F89B0', 0.0075]} />
      <Sky />
      <Moon />
      <Lights />
      <SnowGround />
      <Village />
      <Workshop />
      <Herd />
      <SleighActor />
      <SignalPaths />
      {/* 9. geyik → Noel Baba: barınaktan atölyeye sinyal (santaSem.signal) */}
      <SignalOrb channel="signal.deer" from={barnToWorld(0, 1.9, 3.1)} to={[2.57, 2.34, -0.87]} lift={2.5} />
      {/* reindeerSem.signal(9): kızaktaki Noel Baba'dan dokuz geyiğe */}
      <NineSignals from={[3.05, 2.6, 4.4]} />
      <DreamBubbles />
      <Snowfall />
      {quality.fx && (
        <EffectComposer multisampling={0}>
          {ao ? <N8AO aoRadius={0.55} distanceFalloff={0.6} intensity={2.2} halfRes quality="low" color="#3a2a30" /> : <></>}
          <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.82} luminanceSmoothing={0.25} radius={0.7} />
          {quality.tilt ? <TiltShift2 ref={tilt} blur={0.06} /> : <></>}
          <Vignette offset={0.32} darkness={0.42} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  )
}

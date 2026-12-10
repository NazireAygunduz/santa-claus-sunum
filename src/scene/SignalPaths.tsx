import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { barnToWorld } from './Herd'

/**
 * Sinyal yolları (Slayt 6 teknik modeli): kesikli altın çizgiler, akan tire animasyonu.
 *   zil → Noel Baba      (elflerin santaSem.signal'i)
 *   barınak → Noel Baba  (9. geyiğin santaSem.signal'i)
 *   Noel Baba → koşum    (reindeerSem.signal(9))
 * Görünürlük: anim.paths (0–1).
 */
const SANTA_IN_SLEIGH = new THREE.Vector3(3.05, 2.85, 4.4)
const BELL = new THREE.Vector3(0.48, 2.42, -0.9)
const TEAM = new THREE.Vector3(7.6, 1.3, 4.4)

function arc(a: THREE.Vector3, b: THREE.Vector3, lift: number) {
  const c = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, lift, 0))
  return new THREE.QuadraticBezierCurve3(a, c, b).getPoints(40)
}

export function SignalPaths() {
  const group = useRef<THREE.Group>(null!)
  const lines = useRef<{ material: THREE.Material & { dashOffset: number; opacity: number } }[]>([])
  const paths = useMemo(
    () => [
      { pts: arc(BELL, SANTA_IN_SLEIGH, 2.2), color: '#FFD27A' },
      { pts: arc(new THREE.Vector3(...barnToWorld(0, 1.9, 3.1)), SANTA_IN_SLEIGH, 3.0), color: '#FFD27A' },
      { pts: arc(SANTA_IN_SLEIGH, TEAM, 1.6), color: '#FFE9B0' },
    ],
    [],
  )
  useFrame((_, dt) => {
    const v = live.state.anim.paths ?? 0
    group.current.visible = v > 0.001
    if (!group.current.visible) return
    lines.current.forEach((l, i) => {
      if (!l) return
      l.material.dashOffset -= dt * 0.9
      l.material.opacity = Math.min(1, Math.max(0, (v - i * 0.15) / 0.5))
    })
  })
  return (
    <group ref={group} visible={false}>
      {paths.map((p, i) => (
        <Line
          key={i}
          ref={(el) => void (lines.current[i] = el as unknown as (typeof lines.current)[number])}
          points={p.pts}
          color={p.color}
          lineWidth={5}
          dashed
          dashSize={0.35}
          gapSize={0.22}
          transparent
          toneMapped={false}
        />
      ))}
    </group>
  )
}

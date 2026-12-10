import { useFBO } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'

/**
 * Bölünmüş ekran (Slayt 5): ortada ana kamera (Noel Baba), solda ve sağda
 * iki CANLI kamera paneli. Paneller ayrı kameralardan render-target'a çizilir
 * ve ana kameranın hemen önündeki düzlemlerde gösterilir.
 * Görünürlük: state.ui.split (0–1). Performans: her karede tek panel güncellenir.
 */

export interface PanelDef {
  id: 'elves' | 'deer'
  /** 1920×1080 referansında [x, y, genişlik, yükseklik] */
  rect: [number, number, number, number]
  cam: { pos: THREE.Vector3Tuple; target: THREE.Vector3Tuple; fov: number }
  side: -1 | 1
}

export const PANELS: PanelDef[] = [
  { id: 'elves', rect: [60, 210, 640, 600], cam: { pos: [-0.35, 2.05, 2.35], target: [-0.2, 1.0, -0.75], fov: 46 }, side: -1 },
  { id: 'deer', rect: [1220, 210, 640, 600], cam: { pos: [11.6, 3.0, 11.0], target: [12.7, 0.65, 5.8], fov: 46 }, side: 1 },
]

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)

/** Panelin kayma miktarı (1920 piksel cinsinden), HTML çerçeveler de aynısını kullanır */
export function panelSlidePx(v: number, side: -1 | 1) {
  return (1 - ease(v)) * side * 900
}

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const FRAG = `
  uniform sampler2D map; uniform float opacity; uniform float aspect; uniform float radius; uniform float dim;
  varying vec2 vUv;
  void main(){
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 b = vec2(aspect, 1.0) * 0.5 - radius;
    float d = length(max(abs(p) - b, 0.0)) - radius;
    float a = 1.0 - smoothstep(-0.004, 0.004, d);
    vec3 c = texture2D(map, vUv).rgb;
    float g = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(c, vec3(g) * 0.55, dim);
    gl_FragColor = vec4(c, a * opacity);
  }`

export function SplitPanels() {
  const { gl, scene, camera, size } = useThree()
  const fboA = useFBO(800, 750, { type: THREE.HalfFloatType })
  const fboB = useFBO(800, 750, { type: THREE.HalfFloatType })
  const fbos = [fboA, fboB]
  const meshes = useRef<THREE.Mesh[]>([])
  const frame = useRef(0)
  const cams = useMemo(
    () =>
      PANELS.map((p) => {
        const c = new THREE.PerspectiveCamera(p.cam.fov, p.rect[2] / p.rect[3], 0.1, 900)
        c.position.set(...p.cam.pos)
        c.lookAt(...p.cam.target)
        c.updateMatrixWorld()
        return c
      }),
    [],
  )
  const mats = useMemo(
    () =>
      PANELS.map(
        (p, i) =>
          new THREE.ShaderMaterial({
            uniforms: {
              map: { value: fbos[i].texture },
              opacity: { value: 1 },
              aspect: { value: p.rect[2] / p.rect[3] },
              radius: { value: 0.06 },
              dim: { value: 0 },
            },
            vertexShader: VERT,
            fragmentShader: FRAG,
            transparent: true,
            depthTest: false,
            depthWrite: true,
            fog: false,
          }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const tmp = useMemo(() => ({ fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() }), [])

  useFrame(() => {
    const v = live.state.ui.split ?? 0
    const on = v > 0.001
    meshes.current.forEach((m) => m && (m.visible = on))
    if (!on) return

    // 1) bir paneli güncelle (sırayla); ilk karede ikisini de
    const k = frame.current++ % 2
    const which = frame.current < 3 ? [0, 1] : [k]
    meshes.current.forEach((m) => m && (m.visible = false))
    for (const i of which) {
      gl.setRenderTarget(fbos[i])
      gl.clear()
      gl.render(scene, cams[i])
    }
    gl.setRenderTarget(null)
    meshes.current.forEach((m) => m && (m.visible = true))

    // 2) düzlemleri ana kameranın önüne yerleştir
    camera.updateMatrixWorld()
    const pc = camera as THREE.PerspectiveCamera
    const d = 1
    const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(pc.fov / 2))
    const w = h * (size.width / size.height)
    camera.getWorldDirection(tmp.fwd)
    tmp.right.setFromMatrixColumn(camera.matrixWorld, 0)
    tmp.up.setFromMatrixColumn(camera.matrixWorld, 1)
    const prio = live.state.ui.prio ?? 0
    PANELS.forEach((p, i) => {
      const m = meshes.current[i]
      if (!m) return
      const [x, y, rw, rh] = p.rect
      const cx = x + rw / 2 + panelSlidePx(v, p.side)
      const cy = y + rh / 2
      const nx = (cx / 1920) * 2 - 1
      const ny = 1 - (cy / 1080) * 2
      m.position
        .copy(camera.position)
        .addScaledVector(tmp.fwd, d)
        .addScaledVector(tmp.right, (nx * w) / 2)
        .addScaledVector(tmp.up, (ny * h) / 2)
      m.quaternion.copy(camera.quaternion)
      m.scale.set((rw / 1920) * w, (rh / 1080) * h, 1)
      const mat = mats[i]
      mat.uniforms.opacity.value = Math.min(1, v * 1.5)
      // öncelik: elf paneli soluklaşır
      mat.uniforms.dim.value = p.id === 'elves' ? prio * 0.75 : 0
    })
  })

  return (
    <group>
      {PANELS.map((p, i) => (
        <mesh key={p.id} ref={(el) => void (meshes.current[i] = el!)} material={mats[i]} renderOrder={999} frustumCulled={false} visible={false}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  )
}

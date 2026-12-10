import * as THREE from 'three'

/**
 * Organik, yumuşak formlar için geometri yardımcıları.
 * Karakter gövdeleri lathe profillerinden (armut/fasulye) üretilir; şapkalar
 * eğilmiş konilerdir. Hepsi yüksek segmentli ve pürüzsüz normalli.
 */

const cache = new Map<string, THREE.BufferGeometry>()
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key)
  if (!g) {
    g = make()
    cache.set(key, g)
  }
  return g
}

/**
 * Yumuşak dönel gövde. profile: [yarıçap, yükseklik] noktaları (alttan üste).
 * Uçlar otomatik kapatılır ve noktalar spline ile yumuşatılır.
 */
export function softLathe(key: string, profile: [number, number][], segments = 48) {
  return cached(`lathe:${key}`, () => {
    const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)))
    const pts = curve.getPoints(32)
    pts[0].x = 0
    pts[pts.length - 1].x = 0
    const g = new THREE.LatheGeometry(pts, segments)
    g.computeVertexNormals()
    return g
  })
}

/** Ucu yana sarkan yumuşak şapka (Noel Baba / elf). */
export function floppyHat(key: string, radius: number, height: number, bend: number, droop = 0) {
  return cached(`hat:${key}`, () => {
    const pts: THREE.Vector2[] = []
    const n = 40
    for (let i = 0; i <= n; i++) {
      const t = i / n
      // tabanda hafif şişkin, uca doğru incelen profil
      const r = radius * (1 - t) ** 0.85 * (1 + 0.12 * Math.sin(t * Math.PI))
      pts.push(new THREE.Vector2(Math.max(r, 0.0001), t * height))
    }
    pts[n].x = 0
    const g = new THREE.LatheGeometry(pts, 40)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const t = y / height
      p.setX(i, p.getX(i) + bend * t * t)
      p.setY(i, y - droop * t * t * t)
    }
    g.computeVertexNormals()
    return g
  })
}

/** Uçları yuvarlak kapsül (kol/bacak) */
export function capsule(r: number, len: number) {
  return cached(`cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 10, 24))
}

export function sphere(r = 1, w = 28, h = 18) {
  return cached(`sph:${r}:${w}:${h}`, () => new THREE.SphereGeometry(r, w, h))
}

/** Yay (kapalı göz, gülümseme, kaş) */
export function arc(radius: number, tube: number, angle: number) {
  return cached(`arc:${radius}:${tube}:${angle}`, () => {
    const g = new THREE.TorusGeometry(radius, tube, 10, 24, angle)
    g.rotateZ(-angle / 2 - Math.PI / 2) // yay aşağı bakar (kapalı göz / gülümseme)
    return g
  })
}

/** Çam ağacı katmanı: dalgalı kenarlı koni */
export function pineTier(key: string, r: number, h: number) {
  return cached(`pine:${key}`, () => {
    const pts: THREE.Vector2[] = []
    const n = 12
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const rr = r * (1 - t) ** 1.15 + (t < 0.12 ? 0.06 * r * Math.sin((t / 0.12) * Math.PI) : 0)
      pts.push(new THREE.Vector2(Math.max(rr, 0.0001), t * h))
    }
    pts[n].x = 0
    const g = new THREE.LatheGeometry(pts, 27)
    // kenarlara yumuşak dalga
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const a = Math.atan2(z, x)
      const k = 1 + 0.06 * Math.sin(a * 9) * (1 - p.getY(i) / h)
      p.setX(i, x * k)
      p.setZ(i, z * k)
    }
    g.computeVertexNormals()
    return g
  })
}

/** Karla kaplı çatı örtüsü gibi yumuşak "yastık" kutusu */
export function pillow(key: string, w: number, h: number, d: number, puff = 0.25) {
  return cached(`pillow:${key}`, () => {
    const g = new THREE.BoxGeometry(w, h, d, 16, 4, 16)
    const p = g.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const nx = v.x / (w / 2)
      const ny = v.y / (h / 2)
      const nz = v.z / (d / 2)
      // superellipsoid benzeri yuvarlatma
      const k = 1 - puff * (nx * nx * nz * nz) * 0.6
      v.x *= 1 - puff * 0.15 * ny * ny
      v.z *= 1 - puff * 0.15 * ny * ny
      v.y *= k
      if (ny > 0) v.y += puff * h * (1 - nx * nx) * (1 - nz * nz) * 0.6
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
}

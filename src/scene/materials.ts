import * as THREE from 'three'

/**
 * Soft 3D / "cozy stylized" materyal kütüphanesi.
 * Mat, kadifemsi yüzey + çok hafif el yapımı doku (düşük şiddetli normal map).
 */

export const PALETTE = {
  red: '#A83F44',
  redSoft: '#C2585A',
  green: '#345746',
  greenSoft: '#4E7A5F',
  cream: '#FFF4E5',
  gold: '#EFC17B',
  ginger: '#966447',
  gingerDark: '#6E4630',
  snow: '#DDECF2',
  amber: '#F4BD74',
  skin: '#F0B48E',
  skinElf: '#F5C3A0',
  blush: '#EE9A92',
  ink: '#3A2A26',
}

// ---------- prosedürel dokular ----------

function rand(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Yumuşak "el yapımı" mikro yüzey için düşük frekanslı normal map. */
function makeHandmadeNormal(size = 256) {
  const r = rand(7)
  const h = new Float32Array(size * size)
  // birkaç oktav değer gürültüsü
  for (let o = 0; o < 4; o++) {
    const cells = 4 << o
    const grid = Array.from({ length: (cells + 1) * (cells + 1) }, r)
    const amp = 1 / (1 << o)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells
        const gy = (y / size) * cells
        const ix = Math.floor(gx)
        const iy = Math.floor(gy)
        const fx = gx - ix
        const fy = gy - iy
        const sx = fx * fx * (3 - 2 * fx)
        const sy = fy * fy * (3 - 2 * fy)
        const g = (i: number, j: number) => grid[((iy + j) % cells) * (cells + 1) + ((ix + i) % cells)]
        const v = (g(0, 0) * (1 - sx) + g(1, 0) * sx) * (1 - sy) + (g(0, 1) * (1 - sx) + g(1, 1) * sx) * sy
        h[y * size + x] += v * amp
      }
  }
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const hx = h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]
      const hy = h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]
      const n = new THREE.Vector3(-hx * 6, -hy * 6, 1).normalize()
      const i = (y * size + x) * 4
      data[i] = (n.x * 0.5 + 0.5) * 255
      data[i + 1] = (n.y * 0.5 + 0.5) * 255
      data[i + 2] = (n.z * 0.5 + 0.5) * 255
      data[i + 3] = 255
    }
  const tex = new THREE.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

let _normal: THREE.Texture | null = null
const handmadeNormal = () => (_normal ??= makeHandmadeNormal())

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

/** Sıcak ahşap tahta zemin */
export function woodPlanks(repeatX = 1, repeatY = 1, tone = '#A8754F') {
  const t = canvasTex(512, 512, (c) => {
    const r = rand(3)
    const plankH = 64
    for (let y = 0; y < 512; y += plankH) {
      const base = new THREE.Color(tone).offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.06, (r() - 0.5) * 0.07)
      c.fillStyle = `#${base.getHexString()}`
      c.fillRect(0, y, 512, plankH)
      // damarlar
      c.globalAlpha = 0.09
      for (let k = 0; k < 9; k++) {
        c.strokeStyle = k % 2 ? '#5d3a22' : '#e7b98c'
        c.lineWidth = 1 + r() * 2
        c.beginPath()
        const yy = y + r() * plankH
        c.moveTo(0, yy)
        for (let x = 0; x <= 512; x += 32) c.lineTo(x, yy + Math.sin(x * 0.02 + k) * 3)
        c.stroke()
      }
      c.globalAlpha = 1
      // tahta aralığı (yumuşak)
      c.fillStyle = 'rgba(70,40,25,0.35)'
      c.fillRect(0, y, 512, 2)
      const cut = r() * 512
      c.fillRect(cut, y, 2, plankH)
    }
  })
  t.repeat.set(repeatX, repeatY)
  return t
}

/** Yuvarlak örgü kilim */
export function rugTexture() {
  return canvasTex(512, 512, (c) => {
    const rings = ['#A83F44', '#FFF4E5', '#345746', '#EFC17B', '#A83F44', '#FFF4E5', '#C2585A', '#345746', '#EFC17B']
    for (let i = 0; i < rings.length; i++) {
      c.fillStyle = rings[i]
      c.beginPath()
      c.arc(256, 256, 256 - i * 27, 0, Math.PI * 2)
      c.fill()
    }
    // örgü dokusu
    c.globalAlpha = 0.08
    for (let a = 0; a < 720; a++) {
      c.strokeStyle = a % 2 ? '#000' : '#fff'
      c.beginPath()
      c.arc(256, 256, (a * 0.36) % 256, 0, Math.PI * 2)
      c.stroke()
    }
    c.globalAlpha = 1
  })
}

/** Duvar: krem sıva, üstte çok hafif desen */
export function wallpaper() {
  const t = canvasTex(256, 256, (c) => {
    c.fillStyle = '#F3E1C8'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(168,63,68,0.10)'
    for (let y = 0; y < 256; y += 64)
      for (let x = 0; x < 256; x += 64) {
        const ox = (y / 64) % 2 ? 32 : 0
        c.beginPath()
        c.arc(x + ox + 16, y + 16, 5, 0, Math.PI * 2)
        c.fill()
      }
    c.fillStyle = 'rgba(52,87,70,0.07)'
    for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 6, 256)
  })
  t.repeat.set(3, 1.5)
  return t
}

/** Taş şömine */
export function stoneTexture() {
  return canvasTex(256, 256, (c) => {
    const r = rand(11)
    c.fillStyle = '#8f8379'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 42) {
      const off = (y / 42) % 2 ? 30 : 0
      for (let x = -60; x < 256; x += 60) {
        const col = new THREE.Color('#c9b8a6').offsetHSL(0, (r() - 0.5) * 0.08, (r() - 0.5) * 0.12)
        c.fillStyle = `#${col.getHexString()}`
        c.beginPath()
        c.roundRect(x + off + 3, y + 3, 54, 36, 12)
        c.fill()
      }
    }
  })
}

// ---------- materyaller ----------

const cache = new Map<string, THREE.Material>()

/** Karakterler için: kadifemsi, mat "soft clay" */
export function softClay(color: string, opts: { rough?: number; sheen?: number; normal?: number } = {}) {
  const key = `clay:${color}:${opts.rough}:${opts.sheen}:${opts.normal}`
  let m = cache.get(key)
  if (!m) {
    const c = new THREE.Color(color)
    m = new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: opts.rough ?? 0.7,
      sheen: opts.sheen ?? 0.45,
      sheenRoughness: 0.75,
      sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.45),
      normalMap: handmadeNormal(),
      normalScale: new THREE.Vector2(opts.normal ?? 0.08, opts.normal ?? 0.08),
    })
    cache.set(key, m)
  }
  return m
}

/** Dekor için: mat standart */
export function matte(color: string, rough = 0.85) {
  const key = `matte:${color}:${rough}`
  let m = cache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      normalMap: handmadeNormal(),
      normalScale: new THREE.Vector2(0.05, 0.05),
    })
    cache.set(key, m)
  }
  return m
}

/** Kendinden ışıklı (pencere, ampul, ateş) */
export function glow(color: string, intensity = 2) {
  const key = `glow:${color}:${intensity}`
  let m = cache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.6,
      toneMapped: true,
    })
    cache.set(key, m)
  }
  return m
}

/** Göz: hafif ıslak parlaklık (tek parlak yüzey; plastik değil) */
export function eyeMat() {
  let m = cache.get('eye')
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({ color: '#2a1d1a', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 })
    cache.set('eye', m)
  }
  return m
}

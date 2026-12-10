/**
 * Elf rotaları — hikâyedeki her elfin izlediği yol (atölye iç koordinatları, zemin y=0).
 *
 * Sahne durumunda her elf için tek bir sayı tutulur: `anim['eN.r']` = rota
 * üzerindeki konum (düğüm indeksi, kesirli = iki düğüm arası). Adımlar bu sayıyı
 * hedef düğüme taşır; elf yol boyunca yürür. Konum, yön, yürüyüş fazı ve elf
 * sayacı bu sayıdan saf olarak hesaplanır → geri alma her zaman tutarlıdır.
 *
 * Sayaç (algoritmadaki `elves` değişkeni):
 *   elf kuyruk noktasına (S) vardığında  → elves += 1
 *   yardım noktasından (H) ayrıldığında  → elves -= 1   (getHelp() bitti)
 */

export interface RouteNode {
  x: number
  z: number
  /** yükseklik (varsayılan 0); Noel Baba için orijin yüksekliği */
  y?: number
  /** Bu düğümde dururken bakış yönü (radyan, 0 = +z / kameraya) */
  yaw?: number
  tag?: 'work' | 'queue' | 'help' | 'wait' | 'spawn' | 'sit'
}

// Ortak noktalar
const D_OUT = { x: 0.3, z: -0.9 } // kapının elf tarafı
const D_IN = { x: 1.05, z: -0.95 } // kapının Noel Baba tarafı
const ROOM = { x: 1.65, z: -0.65 } // odaya giriş (yan sehpanın arkası)
const GATE = { x: -1.12, z: -0.6 } // ip bariyerin açıklığı
const BEHIND = { x: -1.45, z: -1.25 } // masa ucunun arkası

/** Noel Baba'nın kapısı önündeki kuyruk yerleri (S1–S3) */
export const QUEUE = {
  S1: { x: 0.22, z: -1.02, yaw: 0.35, tag: 'queue' as const },
  S2: { x: -0.48, z: -0.98, yaw: 0.3, tag: 'queue' as const },
  S3: { x: -0.72, z: -0.18, yaw: 0.35, tag: 'queue' as const },
}
/** Noel Baba'nın önündeki yardım yerleri */
const HELP = {
  H1: { x: 1.75, z: -0.3, yaw: 2.25, tag: 'help' as const },
  H2: { x: 2.1, z: 0.45, yaw: 2.83, tag: 'help' as const },
  H3: { x: 3.3, z: 0.55, yaw: -2.68, tag: 'help' as const },
}

const AROUND_A = { x: -0.45, z: 0.65 } // dönüş: ipin önünden dolaş
const AROUND_B = { x: -1.4, z: 0.55 }
const W1 = { x: -3.6, z: -1.85 }
const W2 = { x: -2.2, z: -1.85 }
const MID = { x: -1.7, z: -1.85 }
const E1_WORK = { x: -3.85, z: -1.4, yaw: 0.05, tag: 'work' as const }
const E2_WORK = { x: -2.4, z: -1.4, yaw: -0.05, tag: 'work' as const }
const E3_WORK = { x: -1.3, z: -0.05, yaw: -0.75, tag: 'work' as const }

export const ELF_ROUTES: Record<'e1' | 'e2' | 'e3' | 'e4', RouteNode[]> = {
  // Elf 1 — meraklı, oyuncak tren
  e1: [
    E1_WORK, // 0
    W1, MID, BEHIND, GATE,
    QUEUE.S1, // 5
    D_OUT, D_IN,
    HELP.H1, // 8
    D_IN, D_OUT, AROUND_A, AROUND_B, BEHIND, MID, W1,
    E1_WORK, // 16 (dönüş)
    W1, MID, BEHIND, GATE,
    QUEUE.S2, // 21 (ikinci tur)
    AROUND_A, AROUND_B, BEHIND, MID, W1,
    E1_WORK, // 27
  ],
  // Elf 2 — sakar, oyuncak ayıcık
  e2: [
    E2_WORK, // 0
    W2, MID, BEHIND, GATE,
    QUEUE.S2, // 5
    D_OUT, D_IN, ROOM,
    HELP.H2, // 9
    ROOM, D_IN, D_OUT, AROUND_A, AROUND_B, BEHIND, MID, W2,
    E2_WORK, // 18
    W2, MID, BEHIND, GATE,
    QUEUE.S3, // 23
    AROUND_A, AROUND_B, BEHIND, MID, W2,
    E2_WORK, // 29
  ],
  // Elf 3 — neşeli, hediye paketi (masanın ucu)
  e3: [
    E3_WORK, // 0
    GATE,
    QUEUE.S3, // 2
    D_OUT, D_IN, ROOM,
    { x: 2.0, z: 0.9 },
    HELP.H3, // 7
    { x: 2.0, z: 0.9 },
    ROOM, D_IN, D_OUT, AROUND_A, AROUND_B,
    E3_WORK, // 14
  ],
  // Elf 4 — sonradan gelen; ip kapalıyken bekler
  e4: [
    { x: -5.4, z: 1.7, yaw: 1.2, tag: 'spawn' }, // 0 (görünmez)
    { x: -3.4, z: 0.9 },
    { x: -2.2, z: 0.35 },
    { x: -1.5, z: -0.3, yaw: 0.5, tag: 'wait' }, // 3
    GATE,
    QUEUE.S1, // 5
    AROUND_A, AROUND_B,
    { x: -2.2, z: 0.35 },
    { x: -4.3, z: 0.2, yaw: -1.0, tag: 'work' }, // 9
  ],
}

/** Her elfin sayaçta sayıldığı rota aralıkları: [kuyruğa varış, yardım noktası] (tur başına bir aralık) */
export const COUNT_RANGE: Record<keyof typeof ELF_ROUTES, [number, number][]> = {
  e1: [[5, 8], [21, 21]],
  e2: [[5, 9], [23, 23]],
  e3: [[2, 7]],
  e4: [[5, 5]],
}

/** Önemli düğüm indeksleri (slayt verisinde kullanılır) */
export const NODE = {
  e1: { work: 0, queue: 5, help: 8, back: 16, queue2: 21, back2: 27 },
  e2: { work: 0, queue: 5, help: 9, back: 18, queue2: 23, back2: 29 },
  e3: { work: 0, queue: 2, help: 7, back: 14 },
  e4: { spawn: 0, wait: 3, queue: 5, work: 9 },
}

/** Sahne durumundan elf sayacı (algoritmadaki `elves`). */
export function elfCount(anim: Record<string, number>) {
  if (anim['sim.on']) return anim['sim.elves'] ?? 0
  let n = 0
  for (const id of Object.keys(ELF_ROUTES) as (keyof typeof ELF_ROUTES)[]) {
    const r = anim[`${id}.r`] ?? 0
    if (COUNT_RANGE[id].some(([a, b]) => r >= a - 0.02 && r <= b + 0.02)) n++
  }
  return n
}

/** Rota üzerinde konum: düğüm indeksinden (kesirli) → x, z, yaw, yürüme mesafesi */
export function samplePath(route: RouteNode[], r: number) {
  const max = route.length - 1
  const t = Math.min(Math.max(r, 0), max)
  const i = Math.min(Math.floor(t), max - 1)
  const f = t - i
  const a = route[i]
  const b = route[i + 1]
  const x = a.x + (b.x - a.x) * f
  const z = a.z + (b.z - a.z) * f
  const y = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * f
  // yürüme mesafesi (yürüyüş fazı için)
  let dist = 0
  for (let k = 0; k < i; k++) dist += Math.hypot(route[k + 1].x - route[k].x, route[k + 1].z - route[k].z)
  dist += Math.hypot(b.x - a.x, b.z - a.z) * f
  // yön: hareket yönü; düğüme yakınken düğümün bakış yönüne yumuşakça döner
  const moveYaw = Math.atan2(b.x - a.x, b.z - a.z)
  const near = f < 0.5 ? a : b
  const nf = f < 0.5 ? f : 1 - f
  let yaw = moveYaw
  if (near.yaw !== undefined && nf < 0.2) {
    const k = 1 - nf / 0.2
    let d = near.yaw - moveYaw
    d = Math.atan2(Math.sin(d), Math.cos(d))
    yaw = moveYaw + d * k * k
  }
  // tam düğüm üzerindeyse ve yönü varsa: o yön
  const onNode = Math.abs(t - Math.round(t)) < 1e-3
  const node = route[Math.round(t)]
  if (onNode && node.yaw !== undefined) yaw = node.yaw
  return { x, y, z, yaw, dist, node: onNode ? node : null }
}

/**
 * Noel Baba'nın rotası (atölye iç koordinatı; y = gövde orijin yüksekliği).
 * Koltuk → ayağa kalk → ön kapı → bahçe → kızağın koltuğu. `anim['santa.r']`.
 * Dış zemin atölye zemininden 0.3 aşağıda; ayaktayken orijin zeminden 0.6 yukarıda.
 */
export const SANTA_ROUTE: RouteNode[] = [
  { x: 2.56, z: -0.91, y: 0.6, yaw: 0.25, tag: 'sit' }, // 0 koltuk
  { x: 2.2, z: 0.25, y: 0.6, yaw: 0.35 }, // 1 kalktı
  { x: 1.25, z: 1.55, y: 0.6 },
  { x: 0.25, z: 2.35, y: 0.6 },
  { x: 0.0, z: 3.2, y: 0.44 }, // 4 kapı önü basamak
  { x: 0.7, z: 4.0, y: 0.3 },
  { x: 2.3, z: 3.35, y: 0.3 },
  { x: 3.05, z: 4.4, y: 0.56, yaw: Math.PI / 2, tag: 'sit' }, // 7 kızak koltuğu
]
export const SANTA_NODE = { chair: 0, sleigh: 7 }

import type { SceneState, Vec3 } from '../engine/types'
import { getUserSpeed } from '../engine/config'
import { SantaSim, type Thread } from './model'

/**
 * Simülasyon ↔ 3D köprüsü (Slayt 11).
 * - Simülasyon durumundan her karakterin hedef konumunu çıkarır ve onu yolda yürütür.
 * - Bir thread'in "varış gerektiren" satırı, karakteri yerine varana kadar çalışmaz
 *   (kod ile animasyon senkron kalır).
 * - Sahne durumunun kanallarını (anim/ui/kamera) her karede simülasyondan yazar.
 */

// ---------------------------------------------------------------------------
// Atölye yol ağı (iç koordinat, zemin y=0). Yönlü kenarlar: içeri ipten (GATE),
// dışarı ipin önünden (AA→AB) — kimse kapalı ipin içinden geçmez.
type P = { x: number; z: number; yaw?: number }
const N: Record<string, P> = {
  WORK1: { x: -3.85, z: -1.4, yaw: 0.05 },
  WORK2: { x: -2.4, z: -1.4, yaw: -0.05 },
  WORK3: { x: -1.3, z: -0.05, yaw: -0.75 },
  WORK4: { x: -4.3, z: 0.2, yaw: -1.0 },
  W1: { x: -3.6, z: -1.85 },
  W2: { x: -2.2, z: -1.85 },
  MID: { x: -1.7, z: -1.85 },
  BEHIND: { x: -1.45, z: -1.25 },
  GATE: { x: -1.12, z: -0.6, yaw: 1.2 },
  WAIT0: { x: -1.55, z: -0.25, yaw: 0.6 },
  WAIT1: { x: -2.0, z: 0.15, yaw: 0.6 },
  WAIT2: { x: -2.45, z: 0.5, yaw: 0.6 },
  WAIT3: { x: -1.95, z: -0.8, yaw: 0.8 },
  S0: { x: 0.22, z: -1.02, yaw: 0.35 },
  S1: { x: -0.48, z: -0.98, yaw: 0.3 },
  S2: { x: -0.72, z: -0.18, yaw: 0.35 },
  D_OUT: { x: 0.3, z: -0.9 },
  D_IN: { x: 1.05, z: -0.95 },
  ROOM: { x: 1.65, z: -0.65 },
  R3: { x: 2.0, z: 0.9 },
  H0: { x: 1.75, z: -0.3, yaw: 2.25 },
  H1: { x: 2.1, z: 0.45, yaw: 2.83 },
  H2: { x: 3.3, z: 0.55, yaw: -2.68 },
  AA: { x: -0.45, z: 0.65 },
  AB: { x: -1.4, z: 0.55 },
  E4A: { x: -2.2, z: 0.35 },
}
const E: [string, string][] = [
  ['WORK1', 'W1'], ['W1', 'WORK1'], ['W1', 'MID'], ['MID', 'W1'],
  ['WORK2', 'W2'], ['W2', 'WORK2'], ['W2', 'MID'], ['MID', 'W2'],
  ['MID', 'BEHIND'], ['BEHIND', 'MID'], ['BEHIND', 'GATE'],
  ['WORK3', 'GATE'], ['WORK4', 'E4A'], ['E4A', 'WORK4'], ['E4A', 'WAIT2'], ['E4A', 'GATE'],
  ['GATE', 'WAIT0'], ['GATE', 'WAIT1'], ['GATE', 'WAIT2'], ['GATE', 'WAIT3'],
  ['BEHIND', 'WAIT3'], ['WORK3', 'WAIT0'], ['WORK3', 'WAIT1'],
  ['WAIT0', 'GATE'], ['WAIT1', 'GATE'], ['WAIT2', 'GATE'], ['WAIT3', 'GATE'],
  ['GATE', 'S0'], ['GATE', 'S1'], ['GATE', 'S2'],
  ['S0', 'D_OUT'], ['S1', 'D_OUT'], ['S2', 'D_OUT'],
  ['D_OUT', 'D_IN'], ['D_IN', 'ROOM'], ['D_IN', 'H0'], ['ROOM', 'H1'], ['ROOM', 'R3'], ['R3', 'H2'],
  ['H0', 'D_IN'], ['H1', 'ROOM'], ['H2', 'R3'], ['R3', 'ROOM'], ['ROOM', 'D_IN'], ['D_IN', 'D_OUT'],
  ['D_OUT', 'AA'], ['S0', 'AA'], ['S1', 'AA'], ['S2', 'AA'],
  ['AA', 'AB'], ['AB', 'BEHIND'], ['AB', 'WORK3'], ['AB', 'E4A'],
]
const ADJ: Record<string, string[]> = {}
for (const [a, b] of E) (ADJ[a] ??= []).push(b)
const dist = (a: string, b: string) => Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z)

/** Yönlü en kısa yol (Dijkstra; küçük ağ) */
function route(from: string, to: string): string[] {
  if (from === to) return [to]
  const d: Record<string, number> = { [from]: 0 }
  const prev: Record<string, string> = {}
  const open = new Set([from])
  while (open.size) {
    let u = ''
    for (const k of open) if (!u || d[k] < d[u]) u = k
    open.delete(u)
    if (u === to) break
    for (const v of ADJ[u] ?? []) {
      const nd = d[u] + dist(u, v)
      if (d[v] === undefined || nd < d[v]) {
        d[v] = nd
        prev[v] = u
        open.add(v)
      }
    }
  }
  if (d[to] === undefined) return [to] // yol yoksa doğrudan
  const out = [to]
  while (out[0] !== from) out.unshift(prev[out[0]])
  return out
}

// ---------------------------------------------------------------------------
interface Mover {
  x: number
  z: number
  yaw: number
  at: string // son varılan düğüm
  path: string[] // kalan düğümler
  goal: string
  moving: boolean
  dist: number
}
const ELF_HOME: Record<string, string> = { e1: 'WORK1', e2: 'WORK2', e3: 'WORK3', e4: 'WORK4' }
const SLOTS = ['S0', 'S1', 'S2']
const HELPS = ['H0', 'H1', 'H2']
const WAITS = ['WAIT0', 'WAIT1', 'WAIT2', 'WAIT3']
const ELF_SPEED = 2.1 // m/s

const CAMS: Record<string, { pos: Vec3; target: Vec3 }> = {
  genel: { pos: [4.6, 6.6, 14.2], target: [4.9, 0.8, 1.3] },
  atolye: { pos: [0.7, 2.9, 6.4], target: [0.6, 1.25, -1.0] },
  barinak: { pos: [11.4, 3.4, 11.6], target: [12.7, 0.7, 5.8] },
  kizak: { pos: [6.4, 3.3, 9.6], target: [2.2, 1.0, 3.2] },
}
export type SimCam = keyof typeof CAMS

/** Teknik katman için: thread'in görünen durumu */
export interface ThreadView {
  status: string
  state: 'running' | 'blocked' | 'done' | 'hidden'
}

class SimController {
  model = new SantaSim()
  playing = false
  /** bekleyen "sonraki adım" istekleri */
  pending = 0
  cam: SimCam = 'genel'
  /** değişiklik dinleyicileri (UI) */
  private listeners = new Set<() => void>()
  version = 0

  // görsel durum
  private movers: Record<string, Mover> = {}
  private deerR: number[] = Array(9).fill(0)
  private santaR = 0
  private wake = 0
  private ready = 0
  private rope = 0
  private lock = 1
  private camPos: Vec3 = [...CAMS.genel.pos]
  private camTarget: Vec3 = [...CAMS.genel.target]
  private fx: Record<string, number> = {}
  private lockCount = 0
  private lastEvent = 0
  private autoT = 0
  private now = 0
  view = new Map<string, ThreadView>()
  active = false

  constructor() {
    this.resetVisual()
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private emit() {
    this.version++
    this.listeners.forEach((f) => f())
  }

  // ---------- kullanıcı komutları ----------
  addElf() {
    if (this.model.addElf()) this.emit()
  }
  addDeer() {
    if (this.model.addDeer()) this.emit()
  }
  next() {
    this.pending++
    this.emit()
  }
  toggle() {
    this.playing = !this.playing
    this.emit()
  }
  setCam(c: SimCam) {
    this.cam = c
    this.emit()
  }
  reset() {
    this.model = new SantaSim()
    this.model.step() // Noel Baba ilk satırını çalıştırır: santaSem.wait() → uyur ⏸
    this.playing = false
    this.pending = 0
    this.resetVisual()
    this.emit()
  }
  private resetVisual() {
    this.movers = {}
    for (const [id, home] of Object.entries(ELF_HOME)) {
      const p = N[home]
      this.movers[id] = { x: p.x, z: p.z, yaw: p.yaw ?? 0, at: home, path: [], goal: home, moving: false, dist: 0 }
    }
    this.deerR = Array(9).fill(0)
    this.santaR = 0
    this.wake = 0
    this.ready = 0
    this.rope = 0
    this.lock = 1
    this.fx = {}
    this.lastEvent = this.model.eventSeq
  }

  // ---------- hedefler ----------
  private elfGoal(t: Thread): string {
    const m = this.model
    if (!t.active) return ELF_HOME[t.id]
    if (t.blockedOn === 'elfTex') return WAITS[Math.min(3, m.sems.elfTex.queue.indexOf(t.id))]
    if (t.pc <= 1) return 'GATE'
    const slot = t.slot >= 0 ? t.slot : Math.min(2, m.elves)
    if (t.pc >= 11) return ELF_HOME[t.id]
    if (t.helped && t.pc >= 8) return HELPS[slot]
    return SLOTS[slot]
  }
  private deerGoal(t: Thread): number {
    if (t.hitched) return 3
    if (!t.active) return 0
    return t.pc >= 7 ? 3 : 2
  }
  /** Bu thread'in sıradaki satırı karakterin yerine varmasını gerektiriyor mu ve henüz varmadı mı */
  private busy = (id: string): boolean => {
    const t = this.model.get(id)
    if (t.kind === 'elf') {
      const mv = this.movers[id]
      return (t.pc === 1 || t.pc === 3) && (mv.moving || mv.at !== this.elfGoal(t))
    }
    if (t.kind === 'deer') return t.pc === 1 && Math.abs(this.deerR[Number(id.slice(1))] - 2) > 1e-3
    // Noel Baba: uyandıktan sonraki satır, uyanma animasyonu bitince (bu arada diğerleri çalışır);
    // prepareSleigh kızağa varınca
    if (t.pc === 1 && this.wake < 0.95) return true
    return t.pc === 3 && Math.abs(this.santaR - 7) > 1e-3
  }

  // ---------- kare güncellemesi ----------
  /** Her karede çağrılır: simülasyonu ilerletir, görseli hareket ettirir, sahne durumunu yazar. */
  apply(state: SceneState, dt: number) {
    const was = this.active
    this.active = (state.ui.sim ?? 0) > 0.5
    if (!this.active) return
    if (!was) this.reset() // slayta her girişte temiz başlangıç
    let stepped = false
    this.now += dt
    const sp = getUserSpeed()

    // otomatik oynatma
    if (this.playing) {
      this.autoT += dt * sp
      if (this.autoT >= 0.55) {
        this.autoT = 0
        if (this.pending === 0) this.pending = 1
      }
    }
    // bekleyen adımları çalıştır (karakter yerinde değilse bekler)
    let guard = 0
    while (this.pending > 0 && guard++ < 3) {
      const t = this.model.step(this.busy)
      if (!t) break
      this.pending--
      stepped = true
    }
    if (this.pending > 0 && !this.model.runnable().length) this.pending = 0 // yapılacak bir şey yok
    // yeni olayların efektleri
    for (const ev of this.model.events) {
      if (ev.seq <= this.lastEvent) continue
      const f = ev.fx
      if (!f) continue
      if (f === 'lock' || f === 'unlock') this.lockCount++
      this.fx[f] = this.now
    }
    this.lastEvent = this.model.eventSeq

    // ---- elfler: yol üzerinde yürü
    for (const t of this.model.threads.filter((x) => x.kind === 'elf')) {
      const mv = this.movers[t.id]
      const goal = this.elfGoal(t)
      if (goal !== mv.goal) {
        mv.goal = goal
        mv.path = route(mv.at, goal).slice(1)
        if (mv.at === goal) mv.path = []
      }
      let step = ELF_SPEED * sp * dt
      mv.moving = mv.path.length > 0
      while (step > 0 && mv.path.length) {
        const nx = N[mv.path[0]]
        const dx = nx.x - mv.x
        const dz = nx.z - mv.z
        const d = Math.hypot(dx, dz)
        if (d <= step) {
          mv.x = nx.x
          mv.z = nx.z
          mv.dist += d
          step -= d
          mv.at = mv.path.shift()!
        } else {
          mv.x += (dx / d) * step
          mv.z += (dz / d) * step
          mv.dist += step
          mv.yaw = Math.atan2(dx, dz)
          step = 0
        }
      }
      if (!mv.path.length) {
        mv.moving = false
        const y = N[mv.at].yaw
        if (y !== undefined) mv.yaw = lerpAngle(mv.yaw, y, Math.min(1, dt * 8))
      }
    }
    // ---- geyikler: rota parametresi
    this.model.threads
      .filter((x) => x.kind === 'deer')
      .forEach((t, i) => {
        this.deerR[i] = approach(this.deerR[i], this.deerGoal(t), 0.75 * sp * dt)
      })
    // ---- Noel Baba
    const santa = this.model.get('santa')
    const atSleigh = santa.pc >= 3 && santa.pc <= 5 ? true : santa.pc === 8 && santa.branch
    this.santaR = approach(this.santaR, atSleigh ? 7 : 0, 2.2 * sp * dt)
    const sleeping = santa.blockedOn === 'santaSem' && this.santaR < 0.01
    this.wake = approach(this.wake, sleeping ? 0 : 1, 0.9 * sp * dt)
    this.ready = approach(this.ready, this.model.sleighReady ? 1 : 0, 1.5 * dt)
    // kırmızı ip = elfTex: değer 0 iken (bir elf kapıyı tutuyor) kapalı
    this.rope = approach(this.rope, this.model.sems.elfTex.value === 0 ? 1 : 0, 3 * dt)
    this.lock = approach(this.lock, this.model.sems.mutex.value > 0 ? 1 : 0, 4 * dt)
    // ---- kamera
    const cam = CAMS[this.cam]
    const k = 1 - Math.exp(-dt * 3)
    for (let i = 0; i < 3; i++) {
      this.camPos[i] += (cam.pos[i] - this.camPos[i]) * k
      this.camTarget[i] += (cam.target[i] - this.camTarget[i]) * k
    }

    // ---- sahne durumunu yaz
    const a = state.anim
    a['sim.on'] = 1
    a['sim.elves'] = this.model.elves
    a['sim.reindeer'] = this.model.reindeer
    for (const t of this.model.threads.filter((x) => x.kind === 'elf')) {
      const mv = this.movers[t.id]
      a[`${t.id}.px`] = mv.x
      a[`${t.id}.pz`] = mv.z
      a[`${t.id}.yaw`] = mv.yaw
      a[`${t.id}.mv`] = mv.moving ? 1 : 0
      a[`${t.id}.dist`] = mv.dist
      a[`${t.id}.work`] = !t.active && !mv.moving && mv.at === ELF_HOME[t.id] ? 1 : 0
      a[`${t.id}.face`] = t.blockedOn === 'elfTex' ? 3 : !t.active ? 0 : t.helped || t.pc >= 9 ? 2 : 1
      a[`q.${t.id}`] = t.active && t.pc < 9 && !t.helped ? 1 : 0
    }
    this.deerR.forEach((r, i) => (a[`d${i}.r`] = r))
    a['santa.r'] = this.santaR
    a['santa.wake'] = this.wake
    a['sleigh.ready'] = this.ready
    const hitchedN = this.model.threads.filter((x) => x.kind === 'deer' && x.hitched).length
    a.hitch = hitchedN === 9 ? 1 : 0
    a.rope = this.rope
    a.lock = this.lock
    a['lock.fx'] = this.lockCount + Math.min(0.999, this.since('lock', 'unlock') / 0.6)
    a['sem.santa'] = this.model.sems.santaSem.value
    a['sem.reindeer'] = this.model.sems.reindeerSem.value
    a['sem.elfTex'] = this.model.sems.elfTex.value
    a['sem.mutex'] = this.model.sems.mutex.value
    a.bell = clamp01(this.since('bell') / 1.2)
    a.signal = clamp01((this.since('bell') - 0.1) / 1.1)
    a['signal.deer'] = clamp01(this.since('deerSignal') / 1.4)
    a.sig9 = clamp01(this.since('sig9') / 1.2)
    a['fx.full'] = clamp01(this.since('elvesFull') / 0.9)
    a['fx.deer'] = clamp01(this.since('deerFull') / 0.9)
    state.deer = 0
    state.camPos = [...this.camPos]
    state.camTarget = [...this.camTarget]
    state.ui['sim.prio'] = this.since('priority') < 6 ? 1 : 0

    // ---- teknik katman görünümü
    this.view.clear()
    for (const t of this.model.threads) {
      const line = this.model.line(t)
      let st: ThreadView['state'] = 'running'
      let status = '▶ ' + line
      if (t.kind !== 'santa' && !t.active) {
        if (t.kind === 'deer') {
          st = t.hitched ? 'done' : 'hidden'
          status = t.hitched ? 'getHitched()' : 'tatilde'
        } else status = 'oyuncak yapıyor'
      } else if (t.blockedOn) {
        st = 'blocked'
        status = '⏸ ' + line
      }
      this.view.set(t.id, { status, state: st })
    }
    if (stepped) this.emit()
  }

  private since(...keys: string[]) {
    let best = Infinity
    for (const k of keys) if (this.fx[k] !== undefined) best = Math.min(best, this.now - this.fx[k])
    return best
  }
}

function clamp01(x: number) {
  return Math.min(1, Math.max(0, x))
}
function approach(v: number, target: number, step: number) {
  return Math.abs(target - v) <= step ? target : v + Math.sign(target - v) * step
}
function lerpAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + d * t
}

/** Uygulama genelinde tek simülasyon */
export const simCtl = new SimController()
;(window as unknown as { __sim: SimController }).__sim = simCtl

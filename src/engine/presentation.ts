import { CatmullRomCurve3, Vector3 } from 'three'
import { effectiveDuration, getUserSpeed, setUserSpeed } from './config'
import type { EngineStatus, SceneState, Slide, Step, TimingKey, Vec3 } from './types'

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) // easeInOutCubic
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function applyPatch(base: SceneState, patch: Partial<SceneState>): SceneState {
  const out = { ...structuredClone(base), ...structuredClone(patch) } as SceneState
  out.ui = { ...base.ui, ...(patch.ui ?? {}) }
  out.anim = { ...base.anim, ...(patch.anim ?? {}) }
  return out
}

/**
 * Tüm slaytların snapshot'larını önceden hesaplar: snaps[s][i] = s. slaytta
 * i adım sonrası. `continue` ile başlayan slayt önceki slaydın son durumunu devralır.
 */
function buildAllSnapshots(slides: Slide[]): SceneState[][] {
  const all: SceneState[][] = []
  for (const slide of slides) {
    let first: SceneState
    if ('continue' in slide.initial) {
      const prev = all[all.length - 1]
      if (!prev) throw new Error(`${slide.id}: ilk slayt 'continue' olamaz`)
      first = applyPatch(prev[prev.length - 1], slide.initial.patch ?? {})
    } else first = structuredClone(slide.initial)
    const snaps = [first]
    for (const step of slide.steps) snaps.push(applyPatch(snaps[snaps.length - 1], step.to))
    all.push(snaps)
  }
  return all
}

/**
 * Bir adımın t anındaki durumu — saf fonksiyon.
 * from = adım başlangıç snapshot'ı, to = bitiş snapshot'ı.
 */
function evaluateStep(step: Step, from: SceneState, to: SceneState, t01: number): SceneState {
  const out = structuredClone(from) as SceneState
  const field = (k: TimingKey) => {
    const win = step.timing?.[k] ?? [0, 1]
    return ease(clamp01((t01 - win[0]) / Math.max(1e-6, win[1] - win[0])))
  }

  // Kamera: Catmull-Rom yolu üzerinde
  const camT = field('camPos')
  if (step.camVia && step.camVia.length) {
    const p = new CatmullRomCurve3(
      [from.camPos, ...step.camVia.map((v) => v.pos), to.camPos].map((v) => new Vector3(...v)),
      false,
      'centripetal',
    ).getPoint(camT)
    const q = new CatmullRomCurve3(
      [from.camTarget, ...step.camVia.map((v) => v.target), to.camTarget].map((v) => new Vector3(...v)),
      false,
      'centripetal',
    ).getPoint(field('camTarget'))
    out.camPos = [p.x, p.y, p.z]
    out.camTarget = [q.x, q.y, q.z]
  } else {
    const tt = field('camTarget')
    out.camPos = from.camPos.map((a, i) => lerp(a, to.camPos[i], camT)) as Vec3
    out.camTarget = from.camTarget.map((a, i) => lerp(a, to.camTarget[i], tt)) as Vec3
  }

  // ekran katmanı öğeleri
  out.ui = { ...to.ui }
  for (const id of new Set([...Object.keys(from.ui), ...Object.keys(to.ui)])) {
    const a = from.ui[id] ?? 0
    const b = to.ui[id] ?? 0
    out.ui[id] = a === b ? a : lerp(a, b, field(`ui.${id}`))
  }

  // hikâye kanalları (karakter rotaları, kapı, zil, sinyal…)
  out.anim = { ...to.anim }
  for (const id of new Set([...Object.keys(from.anim), ...Object.keys(to.anim)])) {
    const a = from.anim[id] ?? 0
    const b = to.anim[id] ?? 0
    out.anim[id] = a === b ? a : lerp(a, b, field(`anim.${id}`))
  }

  for (const k of Object.keys(to) as (keyof SceneState)[]) {
    if (k === 'camPos' || k === 'camTarget' || k === 'ui' || k === 'anim') continue
    const a = from[k]
    const b = to[k]
    if (typeof a === 'number' && typeof b === 'number') {
      ;(out as unknown as Record<string, number>)[k] = lerp(a, b, field(k))
    }
  }
  return out
}

type Listener = () => void
export type Command = 'next' | 'prev' | 'toggle' | 'reset' | 'fullscreen'

/**
 * Sunum motoru. Tek doğruluk kaynağı: (slideIndex, stepIndex, progress).
 * `progress` adımın 0–1 ilerlemesidir; hız değişse bile durum aynı kalır.
 * Ekrandaki durum her zaman bu üçlüden saf olarak hesaplanır.
 */
export class PresentationEngine {
  readonly slides: Slide[]
  private snaps: SceneState[][]
  slideIndex = 0
  stepIndex = 0
  /** Adım ilerlemesi 0–1 (1 = tamamlandı, bekleme durumu) */
  progress = 0
  paused = false
  private listeners = new Set<Listener>()
  private status: EngineStatus

  /** Henüz eklenmemiş sıradaki slaytın adı (presenter view'de geçiş noktası olarak görünür). */
  upcoming: string | null = null

  constructor(slides: Slide[], upcoming: string | null = null) {
    this.slides = slides
    this.upcoming = upcoming
    this.snaps = buildAllSnapshots(slides)
    this.status = this.computeStatus()
  }

  get slide() {
    return this.slides[this.slideIndex]
  }
  get step() {
    return this.slide.steps[this.stepIndex]
  }
  get settled() {
    return this.progress >= 1
  }
  /** Aktif adımın ekrandaki süresi (hız ayarları uygulanmış) */
  get duration() {
    return effectiveDuration(this.step.duration, this.step.kind)
  }
  get speed() {
    return getUserSpeed()
  }
  setSpeed(v: number) {
    setUserSpeed(v)
    this.emit()
  }

  /** Ekrandaki anlık önemli-olay durumu. */
  evaluate(): SceneState {
    const s = this.snaps[this.slideIndex]
    const t01 = clamp01(this.progress)
    return evaluateStep(this.step, s[this.stepIndex], s[this.stepIndex + 1], t01)
  }

  /** Her karede çağrılır. Duraklatılmışsa veya adım bittiyse zaman ilerlemez. */
  tick(dt: number) {
    if (this.paused || this.settled) return
    this.progress = Math.min(1, this.progress + dt / this.duration)
    if (this.settled) this.emit()
  }

  next() {
    if (!this.settled) {
      // PowerPoint davranışı: oynayan animasyonu tamamla
      this.progress = 1
    } else if (this.stepIndex < this.slide.steps.length - 1) {
      this.stepIndex++
      this.progress = 0
    } else if (this.slideIndex < this.slides.length - 1) {
      this.slideIndex++
      this.stepIndex = 0
      this.progress = 0
    }
    this.paused = false
    this.emit()
  }

  prev() {
    if (this.stepIndex > 0) {
      // Önceki adımın tamamlanmış (bekleme) durumuna dön
      this.stepIndex--
      this.progress = 1
    } else if (this.slideIndex > 0) {
      this.slideIndex--
      this.stepIndex = this.slide.steps.length - 1
      this.progress = 1
    } else {
      this.progress = 0
    }
    this.paused = false
    this.emit()
  }

  toggle() {
    if (this.settled) return
    this.paused = !this.paused
    this.emit()
  }

  reset() {
    this.stepIndex = 0
    this.progress = 0
    this.paused = false
    this.emit()
  }

  goTo(slideIndex: number, stepIndex: number, settled = true) {
    this.slideIndex = Math.max(0, Math.min(this.slides.length - 1, slideIndex))
    this.stepIndex = Math.max(0, Math.min(this.slide.steps.length - 1, stepIndex))
    this.progress = settled ? 1 : 0
    this.paused = false
    this.emit()
  }

  run(cmd: Command) {
    if (cmd === 'next') this.next()
    else if (cmd === 'prev') this.prev()
    else if (cmd === 'toggle') this.toggle()
    else if (cmd === 'reset') this.reset()
    else if (cmd === 'fullscreen') toggleFullscreen()
  }

  subscribe = (fn: Listener) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  getStatus = () => this.status

  private computeStatus(): EngineStatus {
    const slide = this.slide
    const step = this.step
    const nextStep = slide.steps[this.stepIndex + 1]
    const nextSlide = this.slides[this.slideIndex + 1]
    return {
      slideIndex: this.slideIndex,
      slideCount: this.slides.length,
      stepIndex: this.stepIndex,
      stepCount: slide.steps.length,
      settled: this.settled,
      paused: this.paused,
      slideTitle: slide.title,
      stepLabel: step.label,
      notes: step.notes,
      nextLabel: nextStep
        ? nextStep.label
        : nextSlide
          ? `▶ Slayt ${this.slideIndex + 2}: ${nextSlide.title}`
          : this.upcoming
            ? `▶ ${this.upcoming} (henüz eklenmedi)`
            : null,
      narrator: slide.narrator,
      speed: getUserSpeed(),
      budget: slide.budget ?? 60,
      budgets: this.slides.map((x) => x.budget ?? 60),
    }
  }

  private emit() {
    this.status = this.computeStatus()
    this.listeners.forEach((l) => l())
  }
}

export function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()
  else document.exitFullscreen?.()
}

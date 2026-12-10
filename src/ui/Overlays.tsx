import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { anchors } from '../scene/DreamBubbles'
import { elfCount } from '../scene/elfRoutes'
import { deerCount } from '../scene/Herd'
import { PANELS, panelSlidePx } from '../scene/SplitPanels'

/*
 * Ekran katmanı (1920×1080 referans). Her öğe `state.ui[id]` değeriyle
 * görünür olur; değer adım ilerledikçe 0→1 animasyonlanır, geri alındığında
 * snapshot'tan doğrudan okunur.
 */

type Caption = { id: string; title: string; sub: string; accent: string }
const CAPTIONS: Caption[] = [
  { id: 'cap.elves', title: 'ELFLER', sub: 'Oyuncak Üretimi', accent: '#4E7A5F' },
  { id: 'cap.deer', title: 'REN GEYİKLERİ', sub: 'Noel Gecesine Hazırlık', accent: '#966447' },
  { id: 'cap.santa', title: 'NOEL BABA', sub: 'Dinleniyor', accent: '#A83F44' },
]

const smooth = (x: number) => x * x * (3 - 2 * x)

/** Kısa açıklama notları (alt orta) */
const NOTES: [string, string][] = [
  ['note.vac', 'Ren geyikleri tatilden tek tek dönüyor.'],
  ['note.notyet', '8 / 9 — henüz değil: Noel Baba uyumaya devam ediyor.'],
  ['note.nine', 'Noel Baba her geyiğe ayrı ayrı “yola çık” der: 9 sinyal.'],
  ['note.sleigh', 'Dokuz geyik tamamlanmadan kızak hazırlanmaz.'],
  ['note.elvesq', 'Elflerin isteği sırada: Noel Baba önce geyiklere bakar.'],
]

/** kod kararması kartı: [üst etiket, başlık] — ui['fade2.text'] indeksi */
const FADE2_TEXTS: [string, string][] = [
  ['KOD', 'Başlangıç değerleri'],
  ['KOD', 'Reindeer thread'],
  ['KOD', 'Elf thread'],
  ['CANLI', 'Canlı simülasyon'],
  ['FİNAL', 'Sonuç'],
]

/** Noel Baba'nın başı (dünya) — çift sinyalin hedefi */
const SANTA_HEAD = new THREE.Vector3(2.57, 2.34, -0.87)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function Overlays() {
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  useEffect(() => {
    let raf = 0
    const v3 = new THREE.Vector3()
    let lastCount = -1
    let lastDeer = -1
    const loop = () => {
      const ui = live.state.ui
      // elf sayacı: sahne durumundan türetilir (algoritmadaki `elves`)
      const n = elfCount(live.state.anim)
      if (n !== lastCount && counterNum.current) {
        lastCount = n
        counterNum.current.textContent = String(n)
        dots.current.forEach((d, i) => d && d.classList.toggle('on', i < n))
        counterNum.current.parentElement?.parentElement?.classList.remove('bump')
        void counterNum.current.offsetWidth
        counterNum.current.parentElement?.parentElement?.classList.add('bump')
      }
      const dn = deerCount(live.state)
      if (dn !== lastDeer && deerNum.current) {
        lastDeer = dn
        deerNum.current.textContent = String(dn)
        deerDots.current.forEach((d, i) => d && d.classList.toggle('on', i < dn))
        const box = deerEl.current
        box?.classList.remove('bump')
        void box?.offsetWidth
        box?.classList.add('bump')
      }
      const fxd = live.state.anim['fx.deer'] ?? 0
      if (deerEl.current) deerEl.current.style.setProperty('--glow', String(fxd > 0 && fxd < 1 ? Math.sin(fxd * Math.PI) : 0))
      const fx = live.state.anim['fx.full'] ?? 0
      if (counterEl.current) counterEl.current.style.setProperty('--glow', String(fx > 0 && fx < 1 ? Math.sin(fx * Math.PI) : 0))
      // kararma geçişi (iki kanal: fade.in − fade.out)
      // kod kararması yazısı: ui['fade2.text'] → FADE2_TEXTS indeksi
      const [fk, ft] = FADE2_TEXTS[Math.round(ui['fade2.text'] ?? 0)] ?? FADE2_TEXTS[0]
      if (fade2Text.current && fade2Text.current.textContent !== ft) fade2Text.current.textContent = ft
      if (fade2Kicker.current && fade2Kicker.current.textContent !== fk) fade2Kicker.current.textContent = fk
      ;[
        [fadeEl.current, 'fade'],
        [fade2El.current, 'fade2'],
      ].forEach(([el, k]) => {
        const e = el as HTMLDivElement | null
        if (!e) return
        const f = Math.min(1, Math.max(0, (ui[`${k}.in`] ?? 0) - (ui[`${k}.out`] ?? 0)))
        e.style.opacity = String(f)
        e.style.visibility = f > 0.001 ? 'visible' : 'hidden'
      })
      // iki taraftan Noel Baba'ya sinyal (Slayt 5)
      if (live.camera) {
        v3.copy(SANTA_HEAD).project(live.camera)
        const tx = (v3.x * 0.5 + 0.5) * 1920
        const ty = (-v3.y * 0.5 + 0.5) * 1080
        ;(['elves', 'deer'] as const).forEach((k, i) => {
          const o = orbs.current[i]
          if (!o) return
          const t = live.state.anim[`sig.${k}`] ?? 0
          const on = t > 0.001 && t < 0.999
          o.style.visibility = on ? 'visible' : 'hidden'
          if (!on) return
          const sx = k === 'elves' ? 700 : 1220
          const sy = 520
          const cx = (sx + tx) / 2
          const cy = Math.min(sy, ty) - 220
          const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * tx
          const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ty
          o.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${0.8 + 0.3 * Math.sin(performance.now() / 60)})`
        })
      }
      const splitRaw = ui.split ?? 0
      const prio = smooth(Math.min(1, Math.max(0, ui.prio ?? 0)))
      const cs = smooth(Math.min(1, Math.max(0, ui['counter.split'] ?? 0)))
      for (const [id, el] of Object.entries(els.current)) {
        if (!el) continue
        const src = el.dataset.src ?? id
        const v = smooth(Math.min(1, Math.max(0, ui[src] ?? 0)))
        el.style.opacity = String(v)
        el.style.visibility = v > 0.001 ? 'visible' : 'hidden'
        const kind = el.dataset.kind
        if (kind === 'caption') el.style.transform = `translateX(${(1 - v) * -40}px)`
        else if (kind === 'counter') {
          const sx = Number(el.dataset.splitX ?? 960)
          el.style.left = `${lerp(960, sx, cs)}px`
          el.style.transform = `translate(-50%, ${(1 - v) * -24}px) scale(${lerp(1, 0.72, cs)})`
        } else if (kind === 'frame') {
          el.style.transform = `translateX(${panelSlidePx(splitRaw, Number(el.dataset.side) as -1 | 1)}px)`
          el.style.setProperty('--prio', String(prio))
        } else if (kind === 'bottomq') el.style.transform = `translate(-50%, ${(1 - v) * 24}px) scale(${0.9 + 0.1 * v})`
        else if (kind === 'summary') el.style.transform = `translate(-50%, -50%) scale(${0.92 + 0.08 * v})`
        else if (kind === 'note') el.style.transform = `translate(-50%, ${(1 - v) * 20}px)`
        else if (kind === 'question') el.style.transform = `translate(-50%, ${(1 - v) * -20}px) scale(${0.94 + 0.06 * v})`
        else if (kind === 'anchor' && live.camera) {
          const a = anchors[id as keyof typeof anchors] as THREE.Vector3 | undefined
          if (a) {
            v3.copy(a).project(live.camera)
            const x = (v3.x * 0.5 + 0.5) * 1920
            const y = (-v3.y * 0.5 + 0.5) * 1080
            el.style.left = `${x}px`
            el.style.top = `${y}px`
          }
          el.style.transform = `translate(-50%, 0) translateY(${(1 - v) * 16}px) scale(${0.9 + 0.1 * v})`
        } else if (kind === 'or' && live.camera) {
          v3.copy(anchors['cond.or']).project(live.camera)
          el.style.left = `${(v3.x * 0.5 + 0.5) * 1920}px`
          el.style.top = `${(-v3.y * 0.5 + 0.5) * 1080}px`
          el.style.transform = `translate(-50%, 0) scale(${0.8 + 0.2 * v})`
        }
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])
  const reg = (id: string) => (el: HTMLDivElement | null) => void (els.current[id] = el)
  const counterNum = useRef<HTMLSpanElement>(null)
  const counterEl = useRef<HTMLDivElement | null>(null)
  const dots = useRef<HTMLSpanElement[]>([])
  const deerNum = useRef<HTMLSpanElement>(null)
  const deerEl = useRef<HTMLDivElement | null>(null)
  const deerDots = useRef<HTMLSpanElement[]>([])
  const fadeEl = useRef<HTMLDivElement>(null)
  const fade2El = useRef<HTMLDivElement>(null)
  const fade2Text = useRef<HTMLSpanElement>(null)
  const fade2Kicker = useRef<HTMLDivElement>(null)
  const orbs = useRef<HTMLDivElement[]>([])

  return (
    <>
      {/* Slayt 5: bölünmüş ekran çerçeveleri */}
      {PANELS.map((p) => (
        <div
          key={p.id}
          ref={reg(`frame.${p.id}`)}
          data-kind="frame"
          data-src="split"
          data-side={p.side}
          className={`panel-frame panel-${p.id}`}
          style={{ left: p.rect[0], top: p.rect[1], width: p.rect[2], height: p.rect[3] }}
        >
          <div className="panel-label">{p.id === 'elves' ? 'ELFLER' : 'REN GEYİKLERİ'}</div>
          {p.id === 'deer' ? <div className="panel-badge">ÖNCELİK</div> : <div className="panel-wait">sırada bekliyor</div>}
        </div>
      ))}
      <div ref={(el) => void (orbs.current[0] = el!)} className="sig-orb" />
      <div ref={(el) => void (orbs.current[1] = el!)} className="sig-orb" />
      <div ref={reg('conflict.q')} data-kind="bottomq" className="bottomq">
        NOEL BABA ÖNCE KİMLE İLGİLENECEK?
      </div>
      <div ref={reg('prio.label')} data-kind="bottomq" className="bottomq prio">
        ÖNCELİK: REN GEYİKLERİ
      </div>
      <div ref={reg('summary')} data-kind="summary" className="summary">
        <div className="summary-title">Öncelik Kuralı</div>
        <div className="summary-sub">Noel Baba her uyandığında sırayla bakar:</div>
        <div className="summary-row deer">
          <span className="summary-n">1</span>
          <span>
            <b>9 ren geyiği hazır mı?</b> → Önce kızak hazırlanır
          </span>
        </div>
        <div className="summary-row elves">
          <span className="summary-n">2</span>
          <span>
            <b>Değilse, 3 elf bekliyor mu?</b> → Elflere yardım edilir
          </span>
        </div>
        <div className="summary-foot">İkisi aynı anda hazırsa: önce geyikler, sonra elfler.</div>
      </div>
      <div ref={fadeEl} className="fade-card">
        <div>Bir sonraki Noel gecesi…</div>
      </div>
      <div ref={fade2El} className="fade-card fade-code">
        <div>
          <div ref={fade2Kicker} className="fade-kicker">
            KOD
          </div>
          <span ref={fade2Text}>Başlangıç değerleri</span>
        </div>
      </div>
      {CAPTIONS.map((c) => (
        <div key={c.id} ref={reg(c.id)} data-kind="caption" className="caption" style={{ ['--accent' as string]: c.accent }}>
          <div className="caption-bar" />
          <div>
            <div className="caption-title">{c.title}</div>
            <div className="caption-sub">{c.sub}</div>
          </div>
        </div>
      ))}
      <div
        ref={(el) => {
          reg('counter.elves')(el)
          counterEl.current = el
        }}
        data-kind="counter"
        data-split-x="380"
        className="counter"
      >
        <div className="counter-dots">
          {[0, 1, 2].map((i) => (
            <span key={i} ref={(el) => void (dots.current[i] = el!)} className="counter-dot">
              <svg viewBox="0 0 24 24" width="34" height="34">
                <path d="M5 13 L12 2 L19 13 Z" fill="currentColor" />
                <circle cx="12" cy="16" r="6.5" fill="#F5C3A0" />
                <circle cx="19" cy="13" r="2" fill="#FFF4E5" />
              </svg>
            </span>
          ))}
        </div>
        <div className="counter-text">
          <span ref={counterNum}>0</span> / 3 ELF
        </div>
      </div>
      <div
        ref={(el) => {
          reg('counter.deer')(el)
          deerEl.current = el
        }}
        data-kind="counter"
        data-split-x="1540"
        className="counter counter-deer"
      >
        <div className="counter-dots">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} ref={(el) => void (deerDots.current[i] = el!)} className="counter-dot deer-dot">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M7 4 L8 9 M8 6 L5 5 M17 4 L16 9 M16 6 L19 5" stroke="#E8D3B0" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="14" r="6.5" fill="currentColor" />
                <circle cx="12" cy="17" r="2" fill="#3A2A26" />
              </svg>
            </span>
          ))}
        </div>
        <div className="counter-text">
          <span ref={deerNum}>0</span> / 9 GEYİK
        </div>
      </div>
      {NOTES.map(([id, text]) => (
        <div key={id} ref={reg(id)} data-kind="note" className="note">
          {text}
        </div>
      ))}
      <div ref={reg('note.wait')} data-kind="note" className="note">
        Yeni elfler mevcut üçlü grup tamamlanana kadar bekler.
      </div>
      <div ref={reg('note.groups')} data-kind="note" className="note">
        Gruplar karışmaz: önceki üçlü bitince yeni grup başlar.
      </div>
      <div ref={reg('wake.question')} data-kind="question" className="question">
        NOEL BABA NE ZAMAN UYANMALI?
      </div>
      <div ref={reg('cond.elves')} data-kind="anchor" className="cond cond-elves">
        <b>3 ELF</b> BİR ARAYA GELDİĞİNDE
      </div>
      <div ref={reg('cond.or')} data-kind="or" className="cond-or">
        ya da
      </div>
      <div ref={reg('cond.deer')} data-kind="anchor" className="cond cond-deer">
        <b>9 REN GEYİĞİ</b> TAMAMLANDIĞINDA
      </div>
    </>
  )
}

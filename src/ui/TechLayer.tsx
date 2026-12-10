import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { live } from '../engine/runtime'
import { allActors, type ActorInfo } from '../scene/actors'
import { CODE_BLOCKS } from './code'

/*
 * Teknik katman (Slayt 6+): hikâye karakterlerinin üstünde thread etiketleri,
 * thread durumları, semaphore rozetleri, "blueprint" tonu, bölüm ve eşleme kartları.
 * Hepsi sahne durumundan (ui / anim kanalları) okunur.
 *   ui.labels   → thread etiketleri      ui.tech  → durumlar + blueprint tonu
 *   ui.sems     → semaphore rozetleri    ui.section / ui.mapping → kartlar
 *   anim['sem.*'] → semaphore değerleri (santa, reindeer, elfTex, mutex)
 */

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

const SEMS: { id: string; name: string; at: THREE.Vector3; atCode?: THREE.Vector3; kind: 'signal' | 'lock'; hint: string; fixed?: [number, number] }[] = [
  { id: 'santa', name: 'santaSem', at: new THREE.Vector3(1.05, 2.05, -0.7), atCode: new THREE.Vector3(0.9, 2.55, -0.85), kind: 'signal', hint: 'zil' },
  { id: 'elfTex', name: 'elfTex', at: new THREE.Vector3(-0.92, 1.05, 0.3), atCode: new THREE.Vector3(-1.1, 2.35, 0.6), kind: 'lock', hint: 'kırmızı ip' },
  { id: 'reindeer', name: 'reindeerSem', at: new THREE.Vector3(4.8, 1.9, 4.4), kind: 'signal', hint: 'kızak sinyali' },
  { id: 'mutex', name: 'mutex', at: new THREE.Vector3(-1.3, 3.3, -3.3), kind: 'lock', hint: 'sayaçların kilidi', fixed: [960, 92] },
]

/** Kamera rozetlerin 3D yerini göremediğinde (ui.semDock) üst sağdaki sabit dizi */
const DOCK: Record<string, [number, number]> = {
  elfTex: [1000, 70],
  santa: [1110, 70],
  reindeer: [1420, 70],
  mutex: [1730, 70],
}

const MAPPING: [string, string][] = [
  ['Noel Baba', 'Santa thread'],
  ['Her elf', 'Elf thread'],
  ['Her ren geyiği', 'Reindeer thread'],
  ['Zil (uyandırma)', 'santaSem'],
  ['Kızaktaki 9 sinyal', 'reindeerSem'],
  ['Kırmızı ip (üçlü grup)', 'elfTex'],
  ['Sayaçların kilidi', 'mutex'],
  ['Elf / geyik sayaçları', 'elves, reindeer'],
]

export function TechLayer() {
  const labels = useRef<HTMLDivElement[]>([])
  const sems = useRef<HTMLDivElement[]>([])
  const semVals = useRef<HTMLSpanElement[]>([])
  const blueprint = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLDivElement>(null)
  const mapping = useRef<HTMLDivElement>(null)
  const deerHead = useRef<HTMLDivElement>(null)
  const elfHead = useRef<HTMLDivElement>(null)
  const varNames = useRef<HTMLDivElement[]>([])

  useEffect(() => {
    let raf = 0
    const v3 = new THREE.Vector3()
    const project = (p: THREE.Vector3) => {
      v3.copy(p).project(live.camera!)
      return { x: (v3.x * 0.5 + 0.5) * 1920, y: (-v3.y * 0.5 + 0.5) * 1080, behind: v3.z > 1 }
    }
    const show = (el: HTMLElement | null, v: number, transform = '') => {
      if (!el) return
      el.style.opacity = String(v)
      el.style.visibility = v > 0.001 ? 'visible' : 'hidden'
      if (transform) el.style.transform = transform
    }
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const s = live.state
      const ui = s.ui
      // eşleme kartı açıkken arka plandaki etiketler soluklaşır
      const dimBg = 1 - 0.85 * smooth(ui.mapping ?? 0)
      const L = (ui.labels ?? 0) * dimBg
      const T = smooth(Math.max(ui.tech ?? 0, ui.status ?? 0))
      show(blueprint.current, smooth(ui.tech ?? 0) * 0.9)
      show(section.current, smooth(ui.section ?? 0), `translate(-50%, ${(1 - smooth(ui.section ?? 0)) * -20}px)`)
      show(mapping.current, smooth(ui.mapping ?? 0), `translate(-50%, -50%) scale(${0.94 + 0.06 * smooth(ui.mapping ?? 0)})`)
      varNames.current.forEach((el, i) => show(el, T * smooth(ui[i === 0 ? 'counter.elves' : 'counter.deer'] ?? 0)))
      if (!live.camera) return
      const anySem = SEMS.some((m) => (ui[`semshow.${m.id}`] ?? 0) > 0.001)
      if (L < 0.001 && (ui.sems ?? 0) < 0.001 && !anySem) {
        labels.current.forEach((el) => show(el, 0))
        sems.current.forEach((el) => show(el, 0))
        show(deerHead.current, 0)
        return
      }
      // thread etiketleri: önce Noel Baba, sonra elfler, sonra geyikler
      const actors = allActors(s)
      let deerCenter = new THREE.Vector3()
      let deerN = 0
      let deerStatus = ''
      const elfCenter = new THREE.Vector3()
      let elfN = 0
      const elfStates: Record<string, number> = {}
      actors.forEach((a: ActorInfo, i) => {
        const el = labels.current[i]
        if (!el) return
        const order = a.kind === 'santa' ? 0 : a.kind === 'elf' ? 0.15 + i * 0.05 : 0.45 + (i - 5) * 0.04
        const v = smooth((L - order) / 0.35)
        if (a.state === 'hidden') return show(el, 0)
        if (a.kind === 'deer') {
          deerCenter.add(a.pos)
          deerN++
          deerStatus = a.status
        }
        if (a.kind === 'elf') {
          elfCenter.add(a.pos)
          elfN++
          elfStates[a.status] = (elfStates[a.status] ?? 0) + 1
        }
        const p = project(a.pos)
        el.style.left = `${p.x}px`
        el.style.top = `${p.y}px`
        el.dataset.state = a.state
        const st = el.querySelector('.tl-status') as HTMLElement | null
        if (st) {
          st.textContent = a.status
          st.style.opacity = String(T)
          st.style.maxHeight = `${T * 40}px`
        }
        show(el, p.behind ? 0 : v, `translate(-50%, -100%) translateY(${(1 - v) * 14}px) scale(${0.85 + 0.15 * v})`)
      })
      // elf grubu başlığı
      if (elfN > 0 && elfHead.current) {
        const c = elfCenter.multiplyScalar(1 / elfN).add(new THREE.Vector3(-0.6, 1.25, 0))
        const p = project(c)
        const v = smooth((L - 0.3) / 0.3)
        elfHead.current.style.left = `${p.x}px`
        elfHead.current.style.top = `${p.y}px`
        const st = elfHead.current.querySelector('.tl-status') as HTMLElement | null
        if (st) {
          // elf kodu gösteriliyorsa: kodu yürüten elf ve satırı; yoksa durum özeti
          const act = Math.round(ui.actor ?? 0)
          const bi = Math.round(ui['code.block'] ?? -1)
          const inElfCode = (ui.code ?? 0) > 0.5 && CODE_BLOCKS[bi]?.id === 'elf' && act > 0
          const a = inElfCode ? actors[act] : undefined
          st.textContent = a
            ? `E${act}  ▶ ${a.status}`
            : Object.entries(elfStates)
                .map(([k, n]) => `${k} ×${n}`)
                .join('  ·  ')
          st.style.opacity = String(T)
          st.style.maxHeight = `${T * 40}px`
        }
        show(elfHead.current, v, `translate(-50%, -100%) scale(${0.85 + 0.15 * v})`)
      } else show(elfHead.current, 0)
      // geyik grubu başlığı
      if (deerN > 0) {
        deerCenter = deerCenter.multiplyScalar(1 / deerN).add(new THREE.Vector3(0, 0.9, 0))
        const p = project(deerCenter)
        const v = smooth((L - 0.75) / 0.25)
        if (deerHead.current) {
          deerHead.current.style.left = `${p.x}px`
          deerHead.current.style.top = `${p.y}px`
          const st = deerHead.current.querySelector('.tl-status') as HTMLElement | null
          // geyik kodu gösteriliyorsa: o an çalışan satır
          const bi = Math.round(ui['code.block'] ?? -1)
          const cur = Math.round(ui['code.cur'] ?? -1)
          const codeLine = (ui.code ?? 0) > 0.5 && CODE_BLOCKS[bi]?.id === 'reindeer' ? CODE_BLOCKS[bi].lines[cur]?.trim() : undefined
          if (codeLine) deerStatus = (codeLine.startsWith('reindeerSem.wait') ? '⏸ ' : '▶ ') + codeLine
          if (st) {
            st.textContent = deerStatus
            st.style.opacity = String(T)
            st.style.maxHeight = `${T * 40}px`
          }
        }
        show(deerHead.current, v, `translate(-50%, -100%) scale(${0.85 + 0.15 * v})`)
      } else show(deerHead.current, 0)
      // semaphore rozetleri
      const S = (ui.sems ?? 0) * dimBg
      SEMS.forEach((m, i) => {
        const el = sems.current[i]
        if (!el) return
        // toplu görünüm (ui.sems) ya da tek tek (ui['semshow.<id>'], kod slaytları)
        const v = Math.max(smooth((S - i * 0.12) / 0.5), smooth(ui[`semshow.${m.id}`] ?? 0))
        const inCode = (ui.codeSplit ?? 0) >= 0.5
        const dock = (ui.semDock ?? 0) >= 0.5 ? DOCK[m.id] : undefined
        const p = dock
          ? { x: dock[0], y: dock[1] }
          : m.fixed && !inCode
            ? { x: m.fixed[0], y: m.fixed[1] }
            : project(inCode && m.atCode ? m.atCode : m.at)
        el.style.left = `${p.x}px`
        el.style.top = `${p.y}px`
        const val = Math.round(s.anim[`sem.${m.id}`] ?? 0)
        const ve = semVals.current[i]
        if (ve && ve.textContent !== String(val)) ve.textContent = String(val)
        el.dataset.zero = val === 0 ? '1' : '0'
        show(el, v, `translate(-50%, -50%) scale(${(0.8 + 0.2 * v) * (dock ? 0.82 : 1)})`)
      })
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  // etiket listesi sabit: 1 Noel Baba + 4 elf + 9 geyik
  const LABELS = ['Santa Thread', 'E1', 'E2', 'E3', 'E4', ...Array.from({ length: 9 }, (_, i) => `R${i + 1}`)]

  return (
    <>
      <div ref={blueprint} className="blueprint" />
      {LABELS.map((t, i) => (
        <div
          key={i}
          ref={(el) => void (labels.current[i] = el!)}
          className={`tl ${i === 0 ? 'tl-santa' : i < 5 ? 'tl-elf tl-chip' : 'tl-deer tl-chip'}`}
        >
          <div className="tl-name">
            <i className="tl-dot" />
            {t}
          </div>
          {i === 0 && <div className="tl-status" />}
        </div>
      ))}
      <div ref={elfHead} className="tl tl-elfhead">
        <div className="tl-name">
          <i className="tl-dot" />
          Elf Thread'leri
        </div>
        <div className="tl-status" />
      </div>
      <div ref={deerHead} className="tl tl-deerhead">
        <div className="tl-name">
          <i className="tl-dot" />9 × Reindeer Thread
        </div>
        <div className="tl-status" />
      </div>
      {SEMS.map((m, i) => (
        <div key={m.id} ref={(el) => void (sems.current[i] = el!)} className={`sem sem-${m.kind}`}>
          <div className="sem-icon">
            {m.kind === 'signal' ? (
              <svg viewBox="0 0 24 24" width="30" height="30">
                <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="30" height="30">
                <path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="currentColor" strokeWidth="2.6" fill="none" />
                <rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" />
              </svg>
            )}
          </div>
          <div className="sem-body">
            <div className="sem-name">{m.name}</div>
            <div className="sem-hint">{m.hint}</div>
          </div>
          <div className="sem-val">
            <span ref={(el) => void (semVals.current[i] = el!)}>0</span>
          </div>
        </div>
      ))}
      {[380, 1540].map((x, i) => (
        <div key={x} ref={(el) => void (varNames.current[i] = el!)} className="varname" style={{ left: x }}>
          {i === 0 ? 'elves' : 'reindeer'}
        </div>
      ))}
      <div ref={section} className="section-card">
        <div className="section-kicker">BÖLÜM 2</div>
        <div className="section-title">Hikâyeden Bilgisayara</div>
        <div className="section-sub">Thread'ler ve Semaphore'lar</div>
      </div>
      <div ref={mapping} className="mapping">
        <div className="mapping-title">Hikâye → Bilgisayar</div>
        <div className="mapping-grid">
          {MAPPING.map(([a, b]) => (
            <div key={a} className="mapping-row">
              <span className="mapping-a">{a}</span>
              <span className="mapping-arrow">→</span>
              <code className="mapping-b">{b}</code>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

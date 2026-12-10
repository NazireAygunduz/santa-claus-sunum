import { useEffect, useRef, useSyncExternalStore } from 'react'
import { live } from '../engine/runtime'
import { simCtl, type SimCam } from '../sim/adapter'

/*
 * Canlı simülasyon paneli (Slayt 11). Görünürlük: ui.simPanel.
 * Düğmeler: Elf ekle (E) · Geyik getir (G) · Sonraki adım (N) · Oynat/Duraklat (Space) · Sıfırla (R)
 */

const CAMS: [SimCam, string][] = [
  ['genel', 'Genel'],
  ['atolye', 'Atölye'],
  ['barinak', 'Barınak'],
  ['kizak', 'Kızak'],
]

const ic = {
  elf: <path d="M6 14 L12 3 L18 14 Z M8 15 a4 4 0 0 0 8 0" />,
  deer: <path d="M8 3 L9 8 M9 5 L6 4 M16 3 L15 8 M15 5 L18 4 M7 13 a5 5 0 0 0 10 0 a5 5 0 0 0 -10 0" />,
  next: <path d="M6 5 L14 12 L6 19 Z M17 5 V19" />,
  play: <path d="M7 5 L19 12 L7 19 Z" />,
  pause: <path d="M7 5 V19 M17 5 V19" />,
  reset: <path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" />,
}
function Icon({ k }: { k: keyof typeof ic }) {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {ic[k]}
    </svg>
  )
}

export function SimPanel() {
  useSyncExternalStore(simCtl.subscribe, () => simCtl.version)
  const panel = useRef<HTMLDivElement>(null)
  const prio = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const ui = live.state.ui
      const v = Math.min(1, Math.max(0, ui.simPanel ?? 0))
      if (panel.current) {
        panel.current.style.opacity = String(v)
        panel.current.style.visibility = v > 0.001 ? 'visible' : 'hidden'
        panel.current.style.transform = `translateX(${(1 - v) * -100}px)`
      }
      if (prio.current) {
        const p = (ui['sim.prio'] ?? 0) * v
        prio.current.style.opacity = String(p)
        prio.current.style.visibility = p > 0.01 ? 'visible' : 'hidden'
      }
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  const m = simCtl.model
  const view = simCtl.view
  const santa = m.get('santa')
  const elves = m.threads.filter((t) => t.kind === 'elf')
  const deer = m.threads.filter((t) => t.kind === 'deer')
  const st = (id: string) => view.get(id)?.state ?? 'running'
  const status = (id: string) => view.get(id)?.status ?? ''
  const idleElves = elves.filter((t) => !t.active).length
  const idleDeer = deer.filter((t) => !t.active && !t.hitched).length + (deer.every((d) => d.hitched) ? 9 : 0)

  return (
    <>
      <div ref={panel} className="sim-panel">
        <div className="sim-title">Canlı Simülasyon</div>
        <div className="sim-sub">Gerçek semaphore'lar · Noel Baba &gt; geyik &gt; elf önceliğiyle zamanlama</div>

        <div className="sim-buttons">
          <button className="sb elf" disabled={!idleElves} onClick={() => simCtl.addElf()}>
            <Icon k="elf" />
            <span>Elf ekle</span>
            <kbd>E</kbd>
          </button>
          <button className="sb deer" disabled={!idleDeer} onClick={() => simCtl.addDeer()}>
            <Icon k="deer" />
            <span>Geyik getir</span>
            <kbd>G</kbd>
          </button>
          <button className="sb" onClick={() => simCtl.next()}>
            <Icon k="next" />
            <span>Sonraki adım</span>
            <kbd>N</kbd>
          </button>
          <button className={`sb ${simCtl.playing ? 'on' : ''}`} onClick={() => simCtl.toggle()}>
            <Icon k={simCtl.playing ? 'pause' : 'play'} />
            <span>{simCtl.playing ? 'Duraklat' : 'Oynat'}</span>
            <kbd>Space</kbd>
          </button>
          <button className="sb ghost" onClick={() => simCtl.reset()}>
            <Icon k="reset" />
            <span>Sıfırla</span>
            <kbd>R</kbd>
          </button>
        </div>

        <div className="sim-cams">
          {CAMS.map(([k, label]) => (
            <button key={k} className={simCtl.cam === k ? 'on' : ''} onClick={() => simCtl.setCam(k)}>
              {label}
            </button>
          ))}
        </div>

        <div className="sim-vars">
          <div className="sv">
            <code>elves</code>
            <b>{m.elves}</b>
          </div>
          <div className="sv">
            <code>reindeer</code>
            <b>{m.reindeer}</b>
          </div>
          {(['santaSem', 'reindeerSem', 'elfTex', 'mutex'] as const).map((k) => (
            <div key={k} className={`sv svsem ${m.sems[k].value === 0 ? "zero" : ""}`}>
              <code>{k}</code>
              <b>{m.sems[k].value}</b>
              {m.sems[k].queue.length > 0 && <i title="bekleyenler">⏸ {m.sems[k].queue.length}</i>}
            </div>
          ))}
        </div>

        <div className="sim-threads">
          <div className={`th santa ${st('santa')} ${m.lastId === 'santa' ? 'last' : ''}`}>
            <i />
            <span className="who">Noel Baba</span>
            <code>{status('santa')}</code>
          </div>
          {elves.map((t) => (
            <div key={t.id} className={`th elf ${t.active ? st(t.id) : 'idle'} ${m.lastId === t.id ? 'last' : ''}`}>
              <i />
              <span className="who">E{t.id.slice(1)}</span>
              <code>{status(t.id)}</code>
            </div>
          ))}
          <div className="th-deer">
            {deer.map((t, i) => (
              <div
                key={t.id}
                className={`dchip ${t.hitched ? 'done' : !t.active ? 'idle' : st(t.id)} ${m.lastId === t.id ? 'last' : ''}`}
                title={status(t.id)}
              >
                R{i + 1}
              </div>
            ))}
          </div>
        </div>

        <div className="sim-log">
          {m.events
            .slice(-6)
            .reverse()
            .map((e, i) => (
              <div key={e.seq} className={i === 0 ? 'new' : ''}>
                <b>{e.who}</b> {e.text}
              </div>
            ))}
          {!m.events.length && <div className="hint">Başlamak için “Elf ekle” ya da “Geyik getir”e basın, sonra “Oynat”.</div>}
        </div>
        <div className="sim-note">Not: kitabın çözümünde getHelp() Noel Baba'yı beklemez; tek elf uzun süre yalnız kalırsa yardımı beklemeden döner.</div>
      </div>
      <div ref={prio} className="sim-prio">
        ÖNCELİK: REN GEYİKLERİ <small>elves == 3 de bekliyor ama önce reindeer &gt;= 9 kontrol edilir</small>
      </div>
    </>
  )
}

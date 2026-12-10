import { useEffect, useMemo, useRef, useState } from 'react'
import { PRESENTATION_CONFIG } from '../engine/config'
import type { EngineStatus } from '../engine/types'
import { keyToCommand, presenterSync } from '../engine/sync'

/**
 * Presenter View — ayrı pencerede açılır (P tuşu). Projektöre gitmez.
 * Konuşmacı notu, sıradaki adım, süre sayacı ve kontroller.
 */
export function Presenter() {
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const [start, setStart] = useState(() => Date.now())
  const [now, setNow] = useState(Date.now())
  // slayt başına geçen süre (prova için)
  const spent = useRef<Record<number, number>>({})
  const cur = useRef<{ slide: number; since: number } | null>(null)
  const sync = useMemo(() => presenterSync(setStatus), [])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500)
    const onKey = (e: KeyboardEvent) => {
      const cmd = keyToCommand(e)
      if (!cmd || cmd === 'fullscreen') return
      e.preventDefault()
      sync.send(cmd)
    }
    window.addEventListener('keydown', onKey)
    document.title = 'Presenter View — Santa Claus Problem'
    return () => {
      window.clearInterval(id)
      window.removeEventListener('keydown', onKey)
      sync.close()
    }
  }, [sync])

  const el = Math.floor((now - start) / 1000)
  const mm = String(Math.floor(el / 60)).padStart(2, '0')
  const ss = String(el % 60).padStart(2, '0')

  // slayt değişince geçen süreyi biriktir
  if (status) {
    const c = cur.current
    if (!c || c.slide !== status.slideIndex) {
      if (c) spent.current[c.slide] = (spent.current[c.slide] ?? 0) + (Date.now() - c.since)
      cur.current = { slide: status.slideIndex, since: Date.now() }
    }
  }
  const slideSec = status && cur.current ? Math.floor(((spent.current[status.slideIndex] ?? 0) + (now - cur.current.since)) / 1000) : 0
  const fmt = (t: number) => `${t < 0 ? '−' : ''}${Math.floor(Math.abs(t) / 60)}:${String(Math.abs(t) % 60).padStart(2, '0')}`
  const budgets = status?.budgets ?? []
  const totalBudget = budgets.reduce((a, b) => a + b, 0)
  const planToHere = budgets.slice(0, (status?.slideIndex ?? 0) + 1).reduce((a, b) => a + b, 0)
  const planBefore = planToHere - (status?.budget ?? 0)
  // plana göre: bu slaytın başlangıcından beri beklenen ile gerçek
  const expectedNow = planBefore + Math.min(slideSec, status?.budget ?? 0)
  const delta = el - expectedNow
  const ratio = status ? slideSec / Math.max(1, status.budget) : 0
  const tone = ratio < 0.8 ? 'ok' : ratio <= 1 ? 'warn' : 'over'
  const resetTimer = () => {
    setStart(Date.now())
    spent.current = {}
    cur.current = status ? { slide: status.slideIndex, since: Date.now() } : null
  }

  if (!status)
    return (
      <div className="presenter">
        <p className="pv-wait">Sunum penceresi bekleniyor… (Sunumu aynı tarayıcıda açık tutun.)</p>
      </div>
    )

  return (
    <div className="presenter">
      <header className="pv-head">
        <div>
          <div className="pv-narr">{status.narrator === 1 ? '1. Anlatıcı · Hikâye' : '2. Anlatıcı · Teknik'}</div>
          <h1>
            {status.slideIndex + 1}. {status.slideTitle}
          </h1>
        </div>
        <div className="pv-timer">{mm}:{ss}</div>
      </header>
      <section className={`pv-budget ${tone}`}>
        <div className="pvb-row">
          <span>
            Bu slayt: <b>{fmt(slideSec)}</b> / {fmt(status.budget)}
          </span>
          <span>
            Toplam: <b>{fmt(el)}</b> / {fmt(totalBudget)} hedef
          </span>
          <span className={delta > 15 ? 'late' : delta < -15 ? 'early' : ''}>
            {Math.abs(delta) <= 15 ? 'Plana uygun' : delta > 0 ? `${fmt(delta)} geride` : `${fmt(-delta)} önde`}
          </span>
          <button onClick={resetTimer}>Süreyi sıfırla</button>
        </div>
        <div className="pvb-bar">
          <i style={{ width: `${Math.min(100, ratio * 100)}%` }} />
        </div>
      </section>
      <section className="pv-now">
        <div className="pv-label">
          Adım {status.stepIndex + 1}/{status.stepCount} · {status.stepLabel}
          <span className={`pv-state ${status.settled ? 'ok' : status.paused ? 'pause' : 'run'}`}>
            {status.settled ? 'bekliyor' : status.paused ? 'duraklatıldı' : 'oynuyor'}
          </span>
        </div>
        <p className="pv-notes">{status.notes}</p>
      </section>
      <section className="pv-next">
        <span>Sıradaki:</span> {status.nextLabel ?? 'Sunumun sonu'}
      </section>
      <section className="pv-speed">
        <span>Animasyon hızı:</span>
        <div className="pv-controls" style={{ marginTop: 0 }}>
          {PRESENTATION_CONFIG.userSpeeds.map((v) => (
            <button key={v} className={status.speed === v ? 'on' : ''} onClick={() => sync.speed(v)}>
              {v}×
            </button>
          ))}
        </div>
      </section>
      <footer className="pv-controls">
        <button onClick={() => sync.send('prev')}>← Önceki</button>
        <button onClick={() => sync.send('toggle')}>Space · Duraklat/Devam</button>
        <button onClick={() => sync.send('reset')}>R · Slaytı başa al</button>
        <button className="primary" onClick={() => sync.send('next')}>
          Sonraki →
        </button>
      </footer>
    </div>
  )
}

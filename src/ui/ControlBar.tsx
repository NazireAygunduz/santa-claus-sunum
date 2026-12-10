import { useEffect, useRef, useState } from 'react'
import { PRESENTATION_CONFIG } from '../engine/config'
import { engine } from '../engine/runtime'
import { openSlideMenu } from './SlideMenu'
import type { EngineStatus } from '../engine/types'

const I = {
  prev: <path d="M15 6l-6 6 6 6" />,
  next: <path d="M9 6l6 6-6 6" />,
  play: <path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="7" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.5" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  reset: <path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" />,
  full: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  menu: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  notes: <path d="M6 4h9l3 3v13H6zM9 10h6M9 14h6M9 18h4" />,
}

function Btn({ icon, title, onClick, disabled }: { icon: keyof typeof I; title: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button className="cb-btn" title={title} onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {I[icon]}
      </svg>
    </button>
  )
}

/** Gizlenebilir küçük sunum çubuğu: fare alta yaklaşınca belirir. */
export function ControlBar({ status }: { status: EngineStatus }) {
  const [visible, setVisible] = useState(true)
  const timer = useRef<number>(0)
  useEffect(() => {
    const show = (e: MouseEvent) => {
      const nearBottom = e.clientY > window.innerHeight - 140
      if (nearBottom) {
        setVisible(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setVisible(false), 2500)
      }
    }
    timer.current = window.setTimeout(() => setVisible(false), 3000)
    window.addEventListener('mousemove', show)
    return () => window.removeEventListener('mousemove', show)
  }, [])

  const s = status
  const atStart = s.slideIndex === 0 && s.stepIndex === 0
  const atEnd = s.slideIndex === s.slideCount - 1 && s.stepIndex === s.stepCount - 1 && s.settled
  return (
    <div className={`controlbar ${visible ? 'show' : ''}`}>
      <Btn icon="prev" title="Önceki adım (←)" onClick={() => engine.prev()} disabled={atStart && s.settled} />
      <Btn icon={s.paused || s.settled ? 'play' : 'pause'} title="Oynat / duraklat (Space)" onClick={() => engine.toggle()} disabled={s.settled} />
      <Btn icon="next" title="Sonraki adım (→)" onClick={() => engine.next()} disabled={atEnd} />
      <div className="cb-sep" />
      <Btn icon="menu" title="Slaytlar (S)" onClick={openSlideMenu} />
      <div className="cb-info">
        <span className="cb-slide">
          Slayt {s.slideIndex + 1}/{s.slideCount}
        </span>
        <span className="cb-dots">
          {Array.from({ length: s.stepCount }).map((_, i) => (
            <i key={i} className={i < s.stepIndex || (i === s.stepIndex && s.settled) ? 'done' : i === s.stepIndex ? 'active' : ''} />
          ))}
        </span>
        <span className="cb-step">{s.stepLabel}</span>
      </div>
      <div className="cb-sep" />
      <div className="cb-speed" title="Geçiş ve olay animasyonlarının hızı (ortam animasyonları etkilenmez)">
        {PRESENTATION_CONFIG.userSpeeds.map((v) => (
          <button key={v} className={s.speed === v ? 'on' : ''} onClick={() => engine.setSpeed(v)}>
            {v}×
          </button>
        ))}
      </div>
      <div className="cb-sep" />
      <Btn icon="reset" title="Slaytı başa al (R)" onClick={() => engine.reset()} />
      <Btn icon="notes" title="Presenter view (P)" onClick={() => window.open(`${location.pathname}?view=presenter`, 'santa-presenter', 'width=1100,height=720')} />
      <Btn icon="full" title="Tam ekran (F)" onClick={() => engine.run('fullscreen')} />
    </div>
  )
}

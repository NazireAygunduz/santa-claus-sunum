import { useEffect, useRef } from 'react'
import { live } from '../engine/runtime'

/*
 * Sonuç slaytı katmanı (Slayt 12).
 *   ui['concl.card'] → "Ne öğrendik?" özet kartı
 *   ui['concl.end']  → "Teşekkürler!" kapanışı
 */

const ROWS: { icon: string; name: string; story: string; lesson: string; tone: string }[] = [
  { icon: 'bell', name: 'santaSem', story: 'Zil', lesson: 'Noel Baba yalnızca gerektiğinde uyanır: 3. elf ya da 9. geyik', tone: 'gold' },
  { icon: 'lock', name: 'mutex', story: 'Sayaç kilidi', lesson: 'Ortak sayaçları aynı anda tek bir thread değiştirir', tone: 'red' },
  { icon: 'lock', name: 'elfTex', story: 'Kırmızı ip', lesson: 'Elf grupları üçer üçer kurulur, birbirine karışmaz', tone: 'red' },
  { icon: 'bell', name: 'reindeerSem', story: 'Kızağın 9 sinyali', lesson: 'Kızak hazırlanmadan hiçbir geyik koşulmaz: signal(9)', tone: 'gold' },
]

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

function Icon({ k }: { k: string }) {
  return k === 'bell' ? (
    <svg viewBox="0 0 24 24" width="34" height="34">
      <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="34" height="34">
      <path d="M7 11V8a5 5 0 0 1 10 0v3" stroke="currentColor" strokeWidth="2.6" fill="none" />
      <rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" />
    </svg>
  )
}

export function Conclusion() {
  const card = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const rows = useRef<HTMLDivElement[]>([])
  useEffect(() => {
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const ui = live.state.ui
      const c = ui['concl.card'] ?? 0
      const e = smooth(ui['concl.end'] ?? 0)
      const cv = smooth(c)
      if (card.current) {
        card.current.style.opacity = String(cv)
        card.current.style.visibility = cv > 0.001 ? 'visible' : 'hidden'
        card.current.style.transform = `translate(-50%, -50%) scale(${0.94 + 0.06 * cv})`
      }
      // satırlar sırayla gelir
      rows.current.forEach((r, i) => {
        if (!r) return
        const v = smooth((c - 0.25 - i * 0.12) / 0.3)
        r.style.opacity = String(v)
        r.style.transform = `translateX(${(1 - v) * -24}px)`
      })
      if (end.current) {
        end.current.style.opacity = String(e)
        end.current.style.visibility = e > 0.001 ? 'visible' : 'hidden'
        end.current.style.transform = `translate(-50%, ${(1 - e) * 24}px) scale(${0.95 + 0.05 * e})`
      }
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <>
      <div ref={card} className="concl-card">
        <div className="concl-title">Ne öğrendik?</div>
        <div className="concl-rows">
          {ROWS.map((r, i) => (
            <div key={r.name} ref={(el) => void (rows.current[i] = el!)} className={`concl-row ${r.tone}`}>
              <span className="concl-icon">
                <Icon k={r.icon} />
              </span>
              <code>{r.name}</code>
              <span className="concl-story">{r.story}</span>
              <span className="concl-lesson">{r.lesson}</span>
            </div>
          ))}
          <div ref={(el) => void (rows.current[4] = el!)} className="concl-row prio">
            <span className="concl-icon">★</span>
            <code>if … elif</code>
            <span className="concl-story">Öncelik</span>
            <span className="concl-lesson">İki grup birlikte hazırsa önce geyikler, sonra elfler</span>
          </div>
        </div>
        <div ref={(el) => void (rows.current[5] = el!)} className="concl-note">
          Not: kitabın çözümünde <code>getHelp()</code> Noel Baba'yı beklemez; elflerin yardımı zamanlamaya bağlıdır.
        </div>
      </div>
      <div ref={end} className="concl-end">
        <div className="concl-thanks">Teşekkürler!</div>
        <div className="concl-q">Sorular?</div>
        <div className="concl-src">Kaynak: Allen B. Downey, The Little Book of Semaphores, §5.5 — Santa Claus Problem</div>
      </div>
    </>
  )
}

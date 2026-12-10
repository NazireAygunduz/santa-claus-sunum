import { useEffect, useState } from 'react'
import { engine } from '../engine/runtime'
import { slides } from '../slides'

/**
 * SLAYT MENÜSÜ — S tuşu veya kontrol çubuğundaki ızgara düğmesi.
 * Solda bütün slaytlar, sağda üzerine gelinen slaytın adımları.
 * Slayta tıklamak: o slayt giriş animasyonuyla baştan başlar.
 * Adıma tıklamak: o adımın tamamlanmış (bekleme) karesine gidilir.
 * Klavye: ↑/↓ slayt seç, → / ← adım seç, Enter git, Esc kapat.
 */
export const openSlideMenu = () => window.dispatchEvent(new Event('slide-menu'))

export function SlideMenu() {
  const [open, setOpen] = useState(false)
  const [sel, setSel] = useState(0)
  const [step, setStep] = useState(-1) // -1: slaytın başı

  const show = () => {
    setSel(engine.slideIndex)
    setStep(-1)
    setOpen(true)
  }
  const goSlide = (i: number) => {
    engine.goTo(i, 0, false)
    setOpen(false)
  }
  const goStep = (i: number, k: number) => {
    engine.goTo(i, k, true)
    setOpen(false)
  }

  useEffect(() => {
    const toggle = () => (open ? setOpen(false) : show())
    window.addEventListener('slide-menu', toggle)
    const onKey = (e: KeyboardEvent) => {
      if (document.body.classList.contains('exporting')) return
      if (!open) {
        if (e.code === 'KeyS' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
          e.preventDefault()
          e.stopImmediatePropagation()
          show()
        }
        return
      }
      // menü açıkken sunum kısayolları çalışmasın
      e.preventDefault()
      e.stopImmediatePropagation()
      const n = slides[sel].steps.length
      if (e.code === 'Escape' || e.code === 'KeyS') setOpen(false)
      else if (e.code === 'ArrowDown') {
        setSel((v) => Math.min(slides.length - 1, v + 1))
        setStep(-1)
      } else if (e.code === 'ArrowUp') {
        setSel((v) => Math.max(0, v - 1))
        setStep(-1)
      } else if (e.code === 'ArrowRight') setStep((v) => Math.min(n - 1, v + 1))
      else if (e.code === 'ArrowLeft') setStep((v) => Math.max(-1, v - 1))
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (step < 0) goSlide(sel)
        else goStep(sel, step)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('slide-menu', toggle)
      window.removeEventListener('keydown', onKey, true)
    }
  })

  if (!open) return null
  const cur = engine.slideIndex
  const s = slides[sel]
  return (
    <div className="smenu-back" onClick={() => setOpen(false)}>
      <div className="smenu" onClick={(e) => e.stopPropagation()}>
        <div className="smenu-head">
          <h3>Slaytlar</h3>
          <span>↑↓ slayt · ←→ adım · Enter git · Esc kapat</span>
        </div>
        <div className="smenu-body">
          <ol className="smenu-list">
            {slides.map((x, i) => (
              <li
                key={x.id}
                className={`${i === sel ? 'sel' : ''} ${i === cur ? 'cur' : ''}`}
                onMouseEnter={() => {
                  setSel(i)
                  setStep(-1)
                }}
                onClick={() => goSlide(i)}
              >
                <b>{i + 1}</b>
                <span className="t">{x.title}</span>
                <span className={`nar n${x.narrator}`}>{x.narrator}. anlatıcı</span>
                {i === cur && <span className="here">şu an</span>}
              </li>
            ))}
          </ol>
          <div className="smenu-steps">
            <button className={`smenu-start ${step < 0 ? 'sel' : ''}`} onClick={() => goSlide(sel)}>
              ▶ Slayt {sel + 1} · baştan başlat
            </button>
            <ol>
              {s.steps.map((st, k) => (
                <li
                  key={st.id}
                  className={`${k === step ? 'sel' : ''} ${sel === cur && k === engine.stepIndex ? 'cur' : ''}`}
                  onMouseEnter={() => setStep(k)}
                  onClick={() => goStep(sel, k)}
                >
                  <b>{k + 1}</b>
                  <span>{st.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}

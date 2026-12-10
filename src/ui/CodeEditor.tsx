import { useEffect, useRef } from 'react'
import { live } from '../engine/runtime'
import { deerCount } from '../scene/Herd'
import { elfCount } from '../scene/elfRoutes'
import { CODE_BLOCKS, highlight } from './code'

/*
 * Kod editörü (sol panel, 1920×1080 referansı). Tüm durum sahne kanallarından:
 *   ui.code            editör görünürlüğü (soldan kayarak gelir)
 *   ui['code.block']   gösterilen kod bloğu (CODE_BLOCKS indeksi)
 *   ui['code.cur']     aktif satır (−1 = yok); daha önceki satırlar "çalıştı" sayılır
 *   ui['lens.N.in'] − ui['lens.N.out']   N. satırda büyüteç (0–1)
 *   ui.watch           değişkenler paneli
 */

const LINE_H = 52
const LINE_H_COMPACT = 36
const LINE_H_DENSE = 33
const lineH = (bi: number) => (CODE_BLOCKS[bi]?.dense ? LINE_H_DENSE : CODE_BLOCKS[bi]?.compact ? LINE_H_COMPACT : LINE_H)
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Açıklamadaki `kod` parçalarını <code> yapar */
function renderExplain(s: string) {
  return s.split(/(`[^`]+`)/g).map((p, i) => (p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : <span key={i}>{p}</span>))
}

export function CodeEditor() {
  const panel = useRef<HTMLDivElement>(null)
  const blocks = useRef<HTMLDivElement[]>([])
  const codeArea = useRef<HTMLDivElement[]>([])
  const lineEls = useRef<HTMLDivElement[][]>(CODE_BLOCKS.map(() => []))
  const lens = useRef<HTMLDivElement>(null)
  const explains = useRef<HTMLDivElement[][]>(CODE_BLOCKS.map(() => []))
  const watchRows = useRef<HTMLDivElement[][]>(CODE_BLOCKS.map(() => []))
  const watchVals = useRef<HTMLSpanElement[][]>(CODE_BLOCKS.map(() => []))
  const condTags = useRef<HTMLSpanElement[][]>(CODE_BLOCKS.map(() => []))

  useEffect(() => {
    let raf = 0
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const s = live.state
      const ui = s.ui
      const v = smooth(ui.code ?? 0)
      const p = panel.current
      if (!p) return
      p.style.opacity = String(v)
      p.style.visibility = v > 0.001 ? 'visible' : 'hidden'
      p.style.transform = `translateX(${(1 - v) * -120}px)`
      if (v < 0.001) return
      const bi = Math.round(ui['code.block'] ?? 0)
      const cur = Math.round(ui['code.cur'] ?? -1)
      blocks.current.forEach((b, i) => b && (b.style.display = i === bi ? 'flex' : 'none'))
      const block = CODE_BLOCKS[bi]
      if (!block) return
      // büyüteç miktarı (aktif satır için)
      // büyüteç: satıra özel çift (Slayt 7) ya da artan sayaç çifti (lensIn − lensOut, tekrar ziyaretler için)
      const L =
        cur >= 0
          ? smooth(Math.max((ui[`lens.${cur}.in`] ?? 0) - (ui[`lens.${cur}.out`] ?? 0), (ui.lensIn ?? 0) - (ui.lensOut ?? 0)))
          : 0
      const LH = lineH(bi)
      const vals = { elves: elfCount(s.anim), reindeer: deerCount(s) }
      lineEls.current[bi].forEach((el, i) => {
        if (!el) return
        el.classList.toggle('active', i === cur)
        el.classList.toggle('ran', i < cur)
        // koşul sonucu etiketi: ui['res.N'] 1 = doğru, 2 = yanlış
        const tag = condTags.current[bi][i]
        if (tag) {
          const r = Math.round(ui[`res.${i}`] ?? 0)
          tag.style.display = r ? 'inline-flex' : 'none'
          if (r) {
            const txt = `${r === 1 ? '✓ doğru' : '✗ yanlış'}  (${block.conds?.[i]?.(vals) ?? ''})`
            if (tag.textContent !== txt) tag.textContent = txt
            tag.dataset.r = String(r)
          }
        }
        if (i === cur) {
          el.style.filter = ''
          el.style.opacity = '1'
        } else {
          el.style.filter = `blur(${L * 3.5}px)`
          el.style.opacity = String(1 - 0.55 * L)
        }
      })
      // kod alanı aktif satıra doğru yakınlaşır
      const ca = codeArea.current[bi]
      if (ca) {
        const y = cur >= 0 ? cur * LH + LH / 2 : 0
        ca.style.transformOrigin = `30% ${y}px`
        ca.style.transform = `scale(${1 + (block.compact ? 0.32 : 0.42) * L})`
      }
      // büyüteç çerçevesi
      if (lens.current) {
        lens.current.style.opacity = String(L)
        lens.current.style.visibility = L > 0.01 ? 'visible' : 'hidden'
        // satır merkezi: başlık (≈58) + üst boşluk (24) + satır
        const y = 82 + (cur >= 0 ? cur * LH + LH / 2 : 0)
        lens.current.style.transform = `translate(330px, ${y}px) translate(-50%, -50%) scale(${0.7 + 0.3 * L}) rotate(-4deg)`
      }
      // açıklama
      explains.current[bi].forEach((el, i) => {
        if (!el) return
        const on = Number(el.dataset.line) === cur
        el.style.opacity = on ? '1' : '0'
        el.style.transform = on ? 'translateY(0)' : 'translateY(14px)'
      })
      // değişkenler
      const W = smooth(ui.watch ?? 0)
      block.watch.forEach((w, i) => {
        const row = watchRows.current[bi][i]
        if (!row) return
        const shown = cur >= w.line
        row.style.opacity = String(shown ? W : 0)
        row.classList.toggle('fresh', cur === w.line)
        const val = w.src === 'elves' ? vals.elves : w.src === 'reindeer' ? vals.reindeer : Math.round(s.anim[w.src] ?? 0)
        const ve = watchVals.current[bi][i]
        if (ve && ve.textContent !== String(val)) ve.textContent = String(val)
      })
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div ref={panel} className="code-panel">
      <div className="code-head">
        <i />
        <i />
        <i />
        <span>santa_claus.py</span>
      </div>
      {CODE_BLOCKS.map((b, bi) => (
        <div key={b.id} ref={(el) => void (blocks.current[bi] = el!)} className={`code-block${b.compact ? ' compact' : ''}${b.dense ? ' dense' : ''}`}>
          <div className="code-scroll">
            <div ref={(el) => void (codeArea.current[bi] = el!)} className="code-area">
              {b.lines.map((ln, i) => (
                <div key={i} ref={(el) => void (lineEls.current[bi][i] = el!)} className="code-line">
                  <span className="ln">{i + 1}</span>
                  <span className="lc">
                    {highlight(ln).map((t, k) => (
                      <span key={k} className={t.c}>
                        {t.t}
                      </span>
                    ))}
                  </span>
                  {b.conds?.[i] && <span ref={(el) => void (condTags.current[bi][i] = el!)} className="cond-tag" />}
                </div>
              ))}
            </div>
          </div>
          <div className="watch">
            <div className="watch-title">Değişkenler</div>
            <div className="watch-grid">
              {b.watch.map((w, i) => (
                <div key={w.name} ref={(el) => void (watchRows.current[bi][i] = el!)} className="watch-row">
                  <code>{w.name}</code>
                  <span ref={(el) => void (watchVals.current[bi][i] = el!)} className="watch-val">
                    0
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="explain-box">
            {Object.entries(b.explain).map(([line, text], k) => (
              <div key={line} ref={(el) => void (explains.current[bi][k] = el!)} data-line={line} className="explain">
                {renderExplain(text)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div ref={lens} className="lens">
        <div className="lens-handle" />
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { engine, live } from '../engine/runtime'
import { slides } from '../slides'
import { effectiveDuration } from '../engine/config'

/**
 * POWERPOINT DIŞA AKTARMA (yerel, ücretsiz)
 * Shift+X ile açılır. Tarayıcının kendi ekran yakalama özelliğiyle (bu sekme)
 * her adımın kararlı karesini PNG, isterseniz her adımın animasyonunu WebM olarak kaydeder.
 * HTML katmanları (kod editörü, yazılar) da görüntüye dahildir.
 * Dosyalar seçilen klasöre yazılır (Chrome/Edge); desteklenmiyorsa tek tek indirilir.
 * Etkileşim (canlı simülasyon) PowerPoint'e taşınamaz: Slayt 11 tek kare/video olarak çıkar.
 */

type Mode = 'png' | 'video'
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const pad = (n: number) => String(n).padStart(2, '0')
const slug = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dir = any

async function writeFile(dir: Dir | null, name: string, blob: Blob) {
  if (dir) {
    const fh = await dir.getFileHandle(name, { create: true })
    const w = await fh.createWritable()
    await w.write(blob)
    await w.close()
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  await wait(350)
}

/** Ekran yakalama akışından tek kare al */
async function grab(video: HTMLVideoElement): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = video.videoWidth
  c.height = video.videoHeight
  c.getContext('2d')!.drawImage(video, 0, 0)
  return new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
}

/** Sahnenin oturmasını bekle (adım bitti + birkaç kare) */
async function settle(extra = 700) {
  const t0 = performance.now()
  while ((!live.ready || !engine.settled) && performance.now() - t0 < 20000) await wait(50)
  await wait(extra)
}

export function Exporter() {
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const abort = useRef(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyX' && e.shiftKey) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (busy) abort.current = true
        else setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [busy])

  async function run(mode: Mode) {
    abort.current = false
    let dir: Dir | null = null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any
    if (w.showDirectoryPicker) {
      try {
        dir = await w.showDirectoryPicker({ mode: 'readwrite' })
      } catch {
        return
      }
    }
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 60, width: 1920, height: 1080 },
        audio: false,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...({ preferCurrentTab: true, selfBrowserSurface: 'include' } as any),
      })
    } catch {
      setMsg('Ekran yakalama izni verilmedi.')
      return
    }
    const video = document.createElement('video')
    video.srcObject = stream
    video.muted = true
    await video.play()

    setBusy(true)
    setOpen(false)
    document.body.classList.add('exporting')
    const oldTitle = document.title
    const back = { s: engine.slideIndex, k: engine.stepIndex }
    const notes: string[] = []
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m))
    try {
      await wait(800)
      outer: for (let s = 0; s < slides.length; s++) {
        const sl = slides[s]
        notes.push(`\n=== Slayt ${s + 1}: ${sl.title} (anlatıcı ${sl.narrator}) ===`)
        for (let k = 0; k < sl.steps.length; k++) {
          if (abort.current) break outer
          const st = sl.steps[k]
          const base = `S${pad(s + 1)}-${pad(k + 1)}-${slug(st.label)}`
          setMsg(`${base}`)
          document.title = `Dışa aktarılıyor ${s + 1}/${slides.length} · ${base}`
          notes.push(`[${base}] ${st.label}\n${st.notes}`)
          if (mode === 'png') {
            engine.goTo(s, k, true)
            await settle(900)
            await writeFile(dir, `${base}.png`, await grab(video))
          } else {
            // adımın başlangıç karesi, kısa bekleme, sonra animasyonu kaydet
            engine.goTo(s, k, false)
            engine.toggle()
            await wait(900)
            const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 })
            const parts: Blob[] = []
            rec.ondataavailable = (e) => e.data.size && parts.push(e.data)
            const done = new Promise((r) => (rec.onstop = r))
            rec.start()
            await wait(250)
            engine.toggle()
            await wait(effectiveDuration(st.duration, st.kind) * 1000 + 900)
            rec.stop()
            await done
            await writeFile(dir, `${base}.webm`, new Blob(parts, { type: 'video/webm' }))
          }
        }
      }
      await writeFile(dir, 'konusmaci-notlari.txt', new Blob([notes.join('\n\n')], { type: 'text/plain;charset=utf-8' }))
      setMsg(abort.current ? 'Durduruldu.' : 'Tamamlandı ✓')
    } catch (err) {
      setMsg('Hata: ' + String(err))
    } finally {
      stream.getTracks().forEach((t) => t.stop())
      document.body.classList.remove('exporting')
      document.title = oldTitle
      engine.goTo(back.s, back.k, true)
      setBusy(false)
      setTimeout(() => setMsg(''), 4000)
    }
  }

  if (!open && !msg) return null
  return (
    <div className="exporter">
      {open && (
        <>
          <h3>PowerPoint için dışa aktar</h3>
          <p>
            Tarayıcı penceresini tam ekran yapın (F). Ekran yakalama isteğinde <b>bu sekmeyi</b> seçin. Her adım ayrı dosya olarak
            seçtiğiniz klasöre yazılır; konuşmacı notları da <code>konusmaci-notlari.txt</code> dosyasına eklenir.
          </p>
          <div className="ex-row">
            <button onClick={() => run('png')}>Her adım: PNG</button>
            <button onClick={() => run('video')}>Her adım: video (WebM)</button>
            <button className="ghost" onClick={() => setOpen(false)}>
              Kapat
            </button>
          </div>
          <small>Dışa aktarma sırasında Shift+X ile durdurabilirsiniz. Canlı simülasyon etkileşimi PowerPoint'e taşınmaz.</small>
        </>
      )}
      {!open && msg && <div className="ex-msg">{busy ? `Kaydediliyor: ${msg}` : msg}</div>}
    </div>
  )
}

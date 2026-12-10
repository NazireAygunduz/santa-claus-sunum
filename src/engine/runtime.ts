import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { Camera } from 'three'
import { PresentationEngine } from './presentation'
import type { SceneState } from './types'
import { slides } from '../slides'
import { simCtl } from '../sim/adapter'

/** Uygulama genelinde tek sunum motoru. */
export const engine = new PresentationEngine(slides)

// Hata ayıklama / test için konsoldan erişim
;(window as unknown as { __engine: PresentationEngine }).__engine = engine

// Prova kısayolu: ?at=2.3 → Slayt 2, Adım 3 (bekleme durumunda) ile aç
const at = new URLSearchParams(location.search).get('at')
if (at) {
  const [sl, st] = at.split('.').map(Number)
  engine.goTo((sl || 1) - 1, (st || 1) - 1, true)
}

/**
 * Her karede bir kez hesaplanan anlık sahne durumu.
 * 3D bileşenler bunu `live.state` üzerinden okur (React render'ı tetiklemeden).
 * `ready`: shader'lar derlenip ilk kareler akıcı çizilene kadar false.
 */
export const live: { state: SceneState; settled: boolean; ready: boolean; camera: Camera | null } = {
  state: engine.evaluate(),
  settled: engine.settled,
  ready: false,
  camera: null,
}

/**
 * Canvas içinde ilk sırada çalışır: zamanı ilerletir ve durumu hesaplar.
 * Sahne hazır olmadan (shader derleme) zaman ilerlemez; böylece giriş
 * animasyonu hiçbir zaman "görünmeden" oynamaz.
 */
export function EngineTicker() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let smooth = 0
    let compiled = false
    const r = gl as unknown as { compileAsync?: (s: unknown, c: unknown) => Promise<unknown> }
    const done = () => {
      compiled = true
      console.info(`[hazırlık] shader derleme: ${Math.round(performance.now())} ms`)
    }
    // tüm materyalleri baştan derle → sahne içinde gezinirken takılma olmasın
    const kick = setTimeout(() => {
      if (r.compileAsync) r.compileAsync(scene, camera).then(done, done)
      else {
        gl.compile(scene, camera)
        done()
      }
    }, 50)
    let last = performance.now()
    const startedAt = last
    let raf = 0
    const watch = () => {
      const now = performance.now()
      const dt = now - last
      last = now
      smooth = compiled && dt < 80 ? smooth + 1 : 0
      // güvenlik: derleme bittiyse en geç ~10 sn sonra yine de başla
      if (smooth >= 8 || (compiled && now - startedAt > 10000)) {
        live.ready = true
        console.info(`[hazırlık] sahne hazır: ${Math.round(performance.now())} ms`)
        return
      }
      raf = requestAnimationFrame(watch)
    }
    raf = requestAnimationFrame(watch)
    return () => {
      clearTimeout(kick)
      cancelAnimationFrame(raf)
    }
  }, [gl, scene, camera])

  useFrame((_, dt) => {
    live.camera = camera
    if (live.ready) engine.tick(Math.min(dt, 1 / 20))
    live.state = engine.evaluate()
    live.settled = engine.settled
    // Canlı simülasyon slaytı: sahne durumunu simülasyon yazar
    simCtl.apply(live.state, Math.min(dt, 1 / 20))
  }, -10)
  return null
}

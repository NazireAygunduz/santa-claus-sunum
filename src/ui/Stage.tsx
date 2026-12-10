import { Canvas } from '@react-three/fiber'
import { Exporter } from './Exporter'
import { SlideMenu } from './SlideMenu'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { engine, live } from '../engine/runtime'
import { hostSync, keyToCommand } from '../engine/sync'
import { World } from '../scene/World'
import { ControlBar } from './ControlBar'
import { Overlays } from './Overlays'
import { TechLayer } from './TechLayer'
import { CodeEditor } from './CodeEditor'
import { SimPanel } from './SimPanel'
import { Conclusion } from './Conclusion'
import { simCtl } from '../sim/adapter'
import { useThree } from '@react-three/fiber'

/** Geliştirme: window.__gl ile draw call sayısını incelemek için */
function StatsProbe() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  ;(window as unknown as { __gl: unknown; __scene: unknown }).__gl = gl
  ;(window as unknown as { __scene: unknown }).__scene = scene
  return null
}

/** 1920×1080 referanslı 16:9 sahne; pencereye letterbox ile sığar. */
function useStageScale() {
  const [box, setBox] = useState({ w: 1920, h: 1080, scale: 1 })
  useEffect(() => {
    const fit = () => {
      const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
      setBox({ w: 1920 * scale, h: 1080 * scale, scale })
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return box
}

/** Başlık kartı — opaklığı sahne durumundan her karede okunur. */
function TitleCard() {
  const title = useRef<HTMLDivElement>(null!)
  const glow = useRef<HTMLDivElement>(null!)
  const sub = useRef<HTMLDivElement>(null!)
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const t = live.state.title
      const s = live.state.subtitle
      glow.current.style.opacity = String(Math.max(t, s))
      title.current.style.opacity = String(t)
      title.current.style.transform = `translateY(${(1 - t) * 24}px) scale(${0.96 + 0.04 * t})`
      title.current.style.filter = `blur(${(1 - t) * 6}px)`
      sub.current.style.opacity = String(s)
      sub.current.style.transform = `translateY(${(1 - s) * 14}px)`
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="title-card">
      <div ref={glow} className="title-glow" />
      <div ref={title} className="title-main">
        SANTA CLAUS PROBLEM
      </div>
      <div ref={sub} className="title-sub">
        Bir Noel Hikâyesiyle Thread Senkronizasyonu
      </div>
    </div>
  )
}

/** Sahne hazır olana kadar görünen yumuşak yükleme perdesi. */
function Loader() {
  const ref = useRef<HTMLDivElement>(null!)
  useEffect(() => {
    let raf = 0
    const loop = () => {
      if (live.ready) {
        ref.current.classList.add('gone')
        return
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={ref} className="loader">
      <div className="loader-flake">❄</div>
      <div>Kuzey Kutbu hazırlanıyor…</div>
    </div>
  )
}

export function Stage() {
  const { w, h, scale } = useStageScale()
  const status = useSyncExternalStore(engine.subscribe, engine.getStatus)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        window.open(`${location.pathname}?view=presenter`, 'santa-presenter', 'width=1100,height=720')
        return
      }
      // canlı simülasyon kısayolları
      if ((live.state.ui.sim ?? 0) > 0.5 && !e.repeat) {
        const k = e.code
        if (k === 'KeyE') return simCtl.addElf()
        if (k === 'KeyG') return simCtl.addDeer()
        if (k === 'KeyN') return simCtl.next()
        if (k === 'Space') {
          e.preventDefault()
          return simCtl.toggle()
        }
        if (k === 'KeyR') return simCtl.reset()
      }
      const cmd = keyToCommand(e)
      if (!cmd) return
      e.preventDefault()
      engine.run(cmd)
    }
    window.addEventListener('keydown', onKey)
    const stop = hostSync(engine)
    return () => {
      window.removeEventListener('keydown', onKey)
      stop()
    }
  }, [])

  return (
    <div className="viewport">
      <div className="stage" style={{ width: w, height: h }}>
        <Canvas
          shadows="soft"
          dpr={Math.min(window.devicePixelRatio, 1.5)}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 38, near: 0.1, far: 900, position: [10, 30, 58] }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace
          }}
        >
          <World />
          <StatsProbe />
        </Canvas>
        <div className="overlay" style={{ transform: `scale(${scale})` }}>
          <TitleCard />
          <TechLayer />
          <Overlays />
          <CodeEditor />
          <SimPanel />
          <Conclusion />
          {status.paused && <div className="paused-badge">❚❚ Duraklatıldı</div>}
        </div>
        <Loader />
        <ControlBar status={status} />
        <Exporter />
        <SlideMenu />
      </div>
    </div>
  )
}

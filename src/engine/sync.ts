import type { Command, PresentationEngine } from './presentation'
import type { EngineStatus } from './types'

/**
 * Sunum penceresi ↔ Presenter View senkronizasyonu (aynı tarayıcı, BroadcastChannel).
 * Sunum penceresi tek doğruluk kaynağıdır; presenter yalnızca komut gönderir.
 */
const CHANNEL = 'santa-claus-sunum'

type Msg = { kind: 'status'; status: EngineStatus } | { kind: 'cmd'; cmd: Command } | { kind: 'speed'; v: number } | { kind: 'hello' }

export function hostSync(engine: PresentationEngine) {
  const ch = new BroadcastChannel(CHANNEL)
  const send = () => ch.postMessage({ kind: 'status', status: engine.getStatus() } satisfies Msg)
  ch.onmessage = (e: MessageEvent<Msg>) => {
    if (e.data.kind === 'cmd' && e.data.cmd !== 'fullscreen') engine.run(e.data.cmd)
    if (e.data.kind === 'speed') engine.setSpeed(e.data.v)
    if (e.data.kind === 'hello') send()
  }
  const unsub = engine.subscribe(send)
  send()
  return () => {
    unsub()
    ch.close()
  }
}

export function presenterSync(onStatus: (s: EngineStatus) => void) {
  const ch = new BroadcastChannel(CHANNEL)
  ch.onmessage = (e: MessageEvent<Msg>) => {
    if (e.data.kind === 'status') onStatus(e.data.status)
  }
  ch.postMessage({ kind: 'hello' } satisfies Msg)
  return {
    send: (cmd: Command) => ch.postMessage({ kind: 'cmd', cmd } satisfies Msg),
    speed: (v: number) => ch.postMessage({ kind: 'speed', v } satisfies Msg),
    close: () => ch.close(),
  }
}

export function keyToCommand(e: KeyboardEvent): Command | null {
  if (e.repeat && e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') return null
  switch (e.code) {
    case 'ArrowRight':
    case 'PageDown': // sunum kumandaları
      return 'next'
    case 'ArrowLeft':
    case 'PageUp':
      return 'prev'
    case 'Space':
      return 'toggle'
    case 'KeyR':
      return 'reset'
    case 'KeyF':
      return 'fullscreen'
  }
  return null
}

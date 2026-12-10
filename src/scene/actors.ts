import * as THREE from 'three'
import type { SceneState } from '../engine/types'
import { DEER_ROUTES, deerRouteParam } from './Herd'
import { ELF_ROUTES, SANTA_ROUTE, samplePath } from './elfRoutes'
import { CODE_BLOCKS } from '../ui/code'
import { simCtl } from '../sim/adapter'

/**
 * Karakterlerin dünya konumları ve thread durumları — sahne durumundan saf olarak.
 * Teknik katman (etiketler, durum rozetleri) bunları kullanır.
 */

const WORKSHOP_Y = 0.3 // atölye iç zemini dünya y'si

export type ThreadState = 'running' | 'blocked' | 'done' | 'hidden'
export interface ActorInfo {
  id: string
  kind: 'santa' | 'elf' | 'deer'
  /** etiketin bağlanacağı dünya noktası (başın üstü) */
  pos: THREE.Vector3
  state: ThreadState
  /** kısa durum metni (kod karşılığıyla) */
  status: string
}

export function santaInfo(s: SceneState): ActorInfo {
  const r = s.anim['santa.r'] ?? 0
  const p = samplePath(SANTA_ROUTE, r)
  if (s.anim['sim.on']) {
    const v = simCtl.view.get('santa')
    return { id: 'santa', kind: 'santa', pos: new THREE.Vector3(p.x, WORKSHOP_Y + p.y + 2.05, p.z), state: v?.state ?? 'running', status: v?.status ?? '' }
  }
  const awake = (s.anim['santa.wake'] ?? 0) > 0.5
  // Santa kodu gösteriliyorsa durum = çalışan satır (kod ↔ animasyon eşleşmesi)
  const bi = Math.round(s.ui['code.block'] ?? -1)
  const cur = Math.round(s.ui['code.cur'] ?? -1)
  if ((s.ui.code ?? 0) > 0.5 && CODE_BLOCKS[bi]?.id === 'santa') {
    const line = CODE_BLOCKS[bi].lines[cur]?.trim()
    if (line) {
      return {
        id: 'santa',
        kind: 'santa',
        pos: new THREE.Vector3(p.x, WORKSHOP_Y + p.y + 2.05, p.z),
        state: !awake && cur === 1 ? 'blocked' : 'running',
        status: (!awake && cur === 1 ? '⏸ ' : '▶ ') + line,
      }
    }
  }
  return {
    id: 'santa',
    kind: 'santa',
    pos: new THREE.Vector3(p.x, WORKSHOP_Y + p.y + 2.05, p.z),
    state: awake ? 'running' : 'blocked',
    status: awake ? 'çalışıyor' : 'santaSem.wait()',
  }
}

export function elfInfo(id: keyof typeof ELF_ROUTES, s: SceneState): ActorInfo {
  if (s.anim['sim.on']) {
    const v = simCtl.view.get(id)
    return {
      id,
      kind: 'elf',
      pos: new THREE.Vector3(s.anim[`${id}.px`] ?? 0, WORKSHOP_Y + 1.45, s.anim[`${id}.pz`] ?? 0),
      state: v?.state ?? 'running',
      status: v?.status ?? '',
    }
  }
  const r = s.anim[`${id}.r`] ?? 0
  const p = samplePath(ELF_ROUTES[id], r)
  const tag = p.node?.tag
  let state: ThreadState = 'running'
  let status = 'yolda'
  if (tag === 'spawn') state = 'hidden'
  else if (tag === 'work') status = 'oyuncak yapıyor'
  else if (tag === 'queue' || tag === 'help') status = 'getHelp()'
  else if (tag === 'wait') {
    state = 'blocked'
    status = 'elfTex.wait()'
  }
  // elf kodu gösterilirken: kodu yürüten elf (ui.actor = 1..4) ve elfTex'te bloklanan elf (anim['blk.eN'])
  const bi = Math.round(s.ui['code.block'] ?? -1)
  if ((s.ui.code ?? 0) > 0.5 && CODE_BLOCKS[bi]?.id === 'elf') {
    if ((s.anim[`blk.${id}`] ?? 0) > 0.5) {
      state = 'blocked'
      status = 'elfTex.wait()'
    } else if (Math.round(s.ui.actor ?? 0) === Number(id.slice(1))) {
      const line = CODE_BLOCKS[bi].lines[Math.round(s.ui['code.cur'] ?? -1)]?.trim()
      if (line) {
        state = 'running'
        status = line
      }
    }
  }
  return { id, kind: 'elf', pos: new THREE.Vector3(p.x, WORKSHOP_Y + 1.45, p.z), state, status }
}

export function deerInfo(i: number, s: SceneState): ActorInfo {
  const r = deerRouteParam(s.anim, s.deer, i)
  const p = samplePath(DEER_ROUTES[i], r)
  if (s.anim['sim.on']) {
    const v = simCtl.view.get(`d${i}`)
    const hidden = p.node?.tag === 'spawn' || !v || v.state === 'hidden'
    return { id: `d${i}`, kind: 'deer', pos: new THREE.Vector3(p.x, 1.35, p.z), state: hidden ? 'hidden' : v.state, status: v?.status ?? '' }
  }
  let state: ThreadState = 'running'
  let status = 'dönüyor'
  if (p.node?.tag === 'spawn') state = 'hidden'
  else if (Math.abs(r - 2) < 1e-3) {
    state = 'blocked'
    status = 'reindeerSem.wait()'
    // geyik kodu gösterilirken: kodu o an yürüten (son gelen) geyik henüz beklemiyor
    const bi = Math.round(s.ui['code.block'] ?? -1)
    const cur = Math.round(s.ui['code.cur'] ?? -1)
    if ((s.ui.code ?? 0) > 0.5 && CODE_BLOCKS[bi]?.id === 'reindeer' && cur >= 0 && cur < 9 && i === Math.ceil(s.deer) - 1) {
      state = 'running'
      status = CODE_BLOCKS[bi].lines[cur]?.trim() ?? ''
    }
  } else if (r >= 3 - 1e-3) {
    state = 'done'
    status = 'getHitched()'
  }
  return { id: `d${i}`, kind: 'deer', pos: new THREE.Vector3(p.x, 1.35, p.z), state, status }
}

export function allActors(s: SceneState): ActorInfo[] {
  return [
    santaInfo(s),
    ...(['e1', 'e2', 'e3', 'e4'] as const).map((id) => elfInfo(id, s)),
    ...DEER_ROUTES.map((_, i) => deerInfo(i, s)),
  ]
}

import type { Slide } from '../engine/types'
import { NODE, SANTA_NODE } from '../scene/elfRoutes'

/**
 * SLAYT 12 — SONUÇ  · 2. anlatıcı
 * "FİNAL — Sonuç" kararmasının altında simülasyon kapanır ve dünya Noel gecesine
 * döner: elfler mutlu şekilde tezgâhta, Noel Baba kızakta, dokuz geyik koşulu.
 * Sonra özet kartı ("Ne öğrendik?") ve kapanış ("Teşekkürler!").
 */
const RESET_T: [number, number] = [0.3, 0.32]
const RESET_UI: Record<string, number> = {
  sim: 0,
  simPanel: 0,
  code: 0,
  codeSplit: 0,
  labels: 0,
  status: 0,
  tech: 0,
  sems: 0,
  semDock: 0,
  'semshow.santa': 0,
  'semshow.reindeer': 0,
  'semshow.elfTex': 0,
  'semshow.mutex': 0,
  'counter.elves': 0,
  'counter.deer': 0,
}
const RESET_ANIM: Record<string, number> = {
  'e1.r': NODE.e1.back,
  'e2.r': NODE.e2.back,
  'e3.r': NODE.e3.back,
  'e4.r': NODE.e4.work,
  'e1.face': 2,
  'e2.face': 2,
  'e3.face': 2,
  'e4.face': 2,
  'q.e1': 0,
  'q.e2': 0,
  'q.e3': 0,
  'blk.e4': 0,
  rope: 0,
  'santa.r': SANTA_NODE.sleigh,
  'santa.wake': 1,
  'sleigh.ready': 1,
  hitch: 1,
  sig9: 1,
  'deer.sub': 9,
  signal: 1,
  'signal.deer': 1,
  ledger: 0,
  paths: 0,
}

const FINAL = { pos: [3.2, 4.4, 12.8] as [number, number, number], target: [3.6, 1.2, 1.0] as [number, number, number] }

export const slide12: Slide = {
  id: 'sonuc',
  title: 'Sonuç',
  narrator: 2,
  budget: 35,
  initial: { continue: true },
  steps: [
    {
      id: 'final',
      label: 'Noel gecesi',
      notes:
        'Ve Noel gecesi geldi: elfler oyuncakları bitirdi, dokuz geyik kızağa koşuldu, Noel Baba yola çıkmaya hazır. ' +
        'Her şey doğru sırayla, kimse birbirinin işini bozmadan oldu.',
      duration: 1.8,
      kind: 'slide',
      to: {
        camPos: FINAL.pos,
        camTarget: FINAL.target,
        deer: 9,
        ui: { 'fade2.in': 5, 'fade2.out': 5, 'fade2.text': 4, ...RESET_UI },
        anim: RESET_ANIM,
      },
      timing: {
        'ui.fade2.text': [0, 0.02],
        'ui.fade2.in': [0, 0.28],
        'ui.fade2.out': [0.55, 0.85],
        camPos: RESET_T,
        camTarget: RESET_T,
        deer: RESET_T,
        ...Object.fromEntries(Object.keys(RESET_UI).map((k) => [`ui.${k}`, RESET_T])),
        ...Object.fromEntries(Object.keys(RESET_ANIM).map((k) => [`anim.${k}`, RESET_T])),
      },
    },
    {
      id: 'ozet',
      label: 'Ne öğrendik?',
      notes:
        'Özetle dört semaphore: santaSem Noel Baba\'yı yalnızca gerektiğinde uyandırır; mutex ortak sayaçları korur; ' +
        'elfTex elf gruplarını üçer üçer ayırır; reindeerSem kızak hazır olmadan geyikleri bekletir. ' +
        'Öncelik if/elif sırasından gelir. Ve bir not: kitabın çözümünde getHelp() Noel Baba\'yı beklemez.',
      duration: 1.6,
      kind: 'text',
      to: { ui: { 'concl.card': 1 } },
      timing: { 'ui.concl.card': [0, 1] },
    },
    {
      id: 'tesekkurler',
      label: 'Teşekkürler · Sorular',
      notes: 'Dinlediğiniz için teşekkürler. Sorularınızı alabiliriz; canlı simülasyona geri dönmek için sol ok tuşunu kullanın.',
      duration: 1.4,
      kind: 'camera',
      to: { camPos: [6.6, 3.7, 12.4], camTarget: [2.4, 1.6, 1.0], ui: { 'concl.card': 0, 'concl.end': 1 } },
      timing: { 'ui.concl.card': [0, 0.3], 'ui.concl.end': [0.4, 0.9] },
    },
  ],
}

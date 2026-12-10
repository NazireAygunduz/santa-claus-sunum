import type { Slide, Step, TimingKey, Vec3 } from '../engine/types'
import { NODE } from '../scene/elfRoutes'

/**
 * SLAYT 7 — SEMAPHORE'LAR (büyüteç)  · 2. anlatıcı
 * Ekran ikiye ayrılır: solda kod editörü, sağda 3D dünya. Kararma kartının
 * altında dünya algoritmanın BAŞLANGIÇ durumuna döner (elfler tezgâhta,
 * geyikler tatilde, Noel Baba uyuyor). Sonra başlangıç kodunun her satırı ayrı
 * bir adımdır: büyüteç satıra yaklaşır → 3D'de karşılığı gösterilir → editör geri döner.
 *
 * Çıkış (Slayt 8 için): kod düzeni açık, tüm başlangıç değerleri atanmış,
 * semaphore rozetleri ve sayaç tahtası görünür.
 */

type Cam = { pos: Vec3; target: Vec3 }
const OVERVIEW: Cam = { pos: [1.2, 3.2, 9.5], target: [0.8, 1.3, -1.0] }

/** Bir kod satırı adımı: büyüteç gir → kamera + mekanizma → büyüteç çık */
function lineStep(o: {
  id: string
  line: number
  label: string
  notes: string
  cam: Cam
  duration?: number
  ui?: Record<string, number>
  anim?: Record<string, number>
  timing?: Partial<Record<TimingKey, [number, number]>>
}): Step {
  return {
    id: o.id,
    label: o.label,
    notes: o.notes,
    duration: o.duration ?? 1.8,
    kind: 'zoom',
    to: {
      camPos: o.cam.pos,
      camTarget: o.cam.target,
      ui: { 'code.cur': o.line, [`lens.${o.line}.in`]: 1, [`lens.${o.line}.out`]: 1, ...(o.ui ?? {}) },
      anim: o.anim ?? {},
    },
    timing: {
      'ui.code.cur': [0, 0.03],
      [`ui.lens.${o.line}.in`]: [0.03, 0.22],
      camPos: [0.1, 0.5],
      camTarget: [0.1, 0.5],
      [`ui.lens.${o.line}.out`]: [0.82, 1],
      ...(o.timing ?? {}),
    },
  }
}

const RESET_T: [number, number] = [0.3, 0.32]
const RESET_ANIM: Record<string, number> = {
  'santa.r': 0,
  'santa.wake': 0,
  'sleigh.ready': 0,
  hitch: 0,
  sig9: 0,
  'deer.sub': 0,
  'fx.deer': 0,
  'deer.cheer': 0,
  'signal.deer': 0,
  signal: 0,
  'sig.elves': 0,
  'sig.deer': 0,
  bell: 0,
  'fx.full': 0,
  rope: 0,
  paths: 0,
  'e1.r': NODE.e1.back,
  'e2.r': NODE.e2.back,
  'e3.r': NODE.e3.work,
  'e4.r': NODE.e4.spawn,
  'e1.face': 0,
  'e2.face': 0,
  'e3.face': 0,
  'e4.face': 0,
  'sem.santa': 0,
  'sem.reindeer': 0,
  'sem.elfTex': 0,
  'sem.mutex': 0,
  ledger: 0,
  lock: 0,
}
const RESET_UI: Record<string, number> = {
  labels: 0,
  tech: 0,
  sems: 0,
  mapping: 0,
  'counter.elves': 0,
  'counter.deer': 0,
  'counter.split': 0,
  codeSplit: 1,
  'code.block': 0,
  'code.cur': -1,
}

export const slide07: Slide = {
  id: 'semaphorelar',
  title: "Semaphore'lar (büyüteç)",
  narrator: 2,
  budget: 70,
  initial: { continue: true },
  steps: [
    {
      id: 'kod',
      label: 'Koda geçiş: başlangıç değerleri',
      notes:
        'Şimdi koda bakalım. Ekranın solunda kitaptaki kod, sağında aynı dünya. Önce her şeyin başladığı ana dönüyoruz: ' +
        'elfler tezgâhta, geyikler tatilde, Noel Baba uyuyor. İlk satırlar değişkenleri ve semaphore\'ları hazırlıyor.',
      duration: 1.8,
      kind: 'slide',
      to: {
        camPos: OVERVIEW.pos,
        camTarget: OVERVIEW.target,
        deer: 0,
        ui: { 'fade2.in': 1, 'fade2.out': 1, code: 1, watch: 1, ...RESET_UI },
        anim: RESET_ANIM,
      },
      timing: {
        'ui.fade2.in': [0, 0.28],
        'ui.fade2.out': [0.55, 0.85],
        camPos: RESET_T,
        camTarget: RESET_T,
        deer: RESET_T,
        ...Object.fromEntries(Object.keys(RESET_UI).map((k) => [`ui.${k}`, RESET_T])),
        ...Object.fromEntries(Object.keys(RESET_ANIM).map((k) => [`anim.${k}`, RESET_T])),
        'ui.code': [0.6, 0.9],
        'ui.watch': [0.7, 0.95],
      },
    },
    lineStep({
      id: 'elves',
      line: 0,
      label: 'elves = 0',
      notes: '`elves` sayacı: Noel Baba\'nın kapısında bekleyen elf sayısı. Başlangıçta 0; bütün elfler tezgâhta.',
      cam: { pos: [-2.5, 2.3, 3.6], target: [-2.6, 0.9, -1.2] },
      duration: 1.5,
    }),
    lineStep({
      id: 'reindeer',
      line: 1,
      label: 'reindeer = 0',
      notes: '`reindeer` sayacı: barınakta bekleyen geyik sayısı. Başlangıçta 0; geyikler tatilde, ağıl boş.',
      cam: { pos: [11.4, 3.4, 11.6], target: [12.7, 0.7, 5.8] },
      duration: 1.6,
    }),
    lineStep({
      id: 'santaSem',
      line: 3,
      label: 'santaSem = Semaphore(0)',
      notes:
        'santaSem Noel Baba\'yı uyandırmak için. Değeri 0: Noel Baba santaSem.wait() ile uyur ve biri ' +
        'signal() yapana kadar bekler. Hikâyedeki zil bu semaphore. Kim çalacak? Üçüncü elf ya da dokuzuncu geyik.',
      cam: { pos: [-0.1, 2.5, 3.7], target: [1.25, 1.9, -0.9] },
      ui: { 'semshow.santa': 1 },
      timing: { 'ui.semshow.santa': [0.35, 0.6] },
    }),
    lineStep({
      id: 'reindeerSem',
      line: 4,
      label: 'reindeerSem = Semaphore(0)',
      notes:
        'reindeerSem: geyiklerin beklediği yer. Değeri 0 olduğu için gelen her geyik reindeerSem.wait()\'te bekler. ' +
        'Noel Baba kızağı hazırlayınca reindeerSem.signal(9) ile dokuzunu da bırakacak.',
      cam: { pos: [8.2, 6.0, 14.5], target: [8.6, 0.8, 4.6] },
      ui: { 'semshow.reindeer': 1 },
      timing: { 'ui.semshow.reindeer': [0.35, 0.6] },
    }),
    lineStep({
      id: 'elfTex',
      line: 6,
      label: 'elfTex = Semaphore(1)',
      notes:
        'elfTex: elf grubunun kapısı, hikâyedeki kırmızı ip. Değeri 1: ilk elf hemen geçebilir. ' +
        'Grubu tamamlayan üçüncü elf onu bırakmaz; böylece dördüncü elf bekler.',
      cam: { pos: [0.6, 2.0, 2.6], target: [-0.9, 0.8, -0.6] },
      ui: { 'semshow.elfTex': 1 },
      anim: { 'sem.elfTex': 1, 'rope.glow': 1 },
      timing: { 'ui.semshow.elfTex': [0.35, 0.6], 'anim.sem.elfTex': [0.3, 0.32], 'anim.rope.glow': [0.35, 0.95] },
    }),
    lineStep({
      id: 'mutex',
      line: 7,
      label: 'mutex = Semaphore(1)',
      notes:
        'mutex: ortak sayaçların kilidi. elves ve reindeer\'i birden fazla thread aynı anda değiştirmesin diye, ' +
        'sayaçlara dokunan her thread önce bu kilidi alır. Değeri 1: kilit şu an serbest.',
      cam: { pos: [-0.2, 2.05, 0.7], target: [-0.3, 2.0, -3.4] },
      duration: 2.0,
      ui: { 'semshow.mutex': 1 },
      anim: { 'sem.mutex': 1, ledger: 1, lock: 1, 'lock.fx': 1 },
      timing: {
        'anim.sem.mutex': [0.3, 0.32],
        'anim.ledger': [0.3, 0.55],
        'anim.lock': [0.55, 0.72],
        'anim.lock.fx': [0.55, 0.95],
        'ui.semshow.mutex': [0.5, 0.72],
      },
    }),
    {
      id: 'hazir',
      label: 'Başlangıç durumu hazır',
      notes:
        'Başlangıç durumu: iki sayaç 0; santaSem ve reindeerSem 0 (bekletirler); elfTex ve mutex 1 (ilk geleni geçirirler). ' +
        'Şimdi Noel Baba\'nın kodunu adım adım çalıştıralım.',
      duration: 1.2,
      kind: 'camera',
      to: { camPos: OVERVIEW.pos, camTarget: OVERVIEW.target, ui: { 'code.cur': 8 } },
      timing: { 'ui.code.cur': [0, 0.03] },
    },
  ],
}

import type { Slide, Step, TimingKey, Vec3 } from '../engine/types'
import { SANTA_NODE } from '../scene/elfRoutes'

/**
 * SLAYT 9 — REINDEER ALGORİTMASI  · 2. anlatıcı
 *   mutex.wait(); reindeer += 1; if reindeer == 9: santaSem.signal(); mutex.signal()
 *   reindeerSem.wait(); getHitched()
 * Önce R1 her satırı tek tek geçer; R2–R8 aynı yolu hızlıca izler; R9 dokuzuncu
 * olduğu için santaSem.signal() yapar. Dokuzu da reindeerSem.wait()'te bekler;
 * Noel Baba (kendi kodu) kızağı hazırlayıp signal(9) yapınca hepsi getHitched().
 *
 * Sayaç (reindeer) = gelen geyik − deer.sub. Geliş anında deer.sub artırılıp
 * `reindeer += 1` satırında geri alınır; böylece sayaç tam o satırda artar.
 */

const CAM: Record<string, { pos: Vec3; target: Vec3 }> = {
  barn: { pos: [11.4, 3.4, 11.6], target: [12.7, 0.7, 5.8] },
  wide: { pos: [8.3, 7.6, 15.2], target: [8.6, 0.7, 4.9] },
  hitch: { pos: [6.6, 6.0, 11.6], target: [6.9, 0.6, 4.3] },
}

let lens = 100 // önceki slaytların büyüteç sayaçlarından büyük olmalı
let lockFx = 2 // Slayt 8'in son değeri
function line(o: {
  id: string
  line: number
  label: string
  notes: string
  cam?: keyof typeof CAM
  duration?: number
  deer?: number
  ui?: Record<string, number>
  anim?: Record<string, number>
  timing?: Partial<Record<TimingKey, [number, number]>>
}): Step {
  lens++
  const cam = o.cam ? CAM[o.cam] : undefined
  return {
    id: o.id,
    label: o.label,
    notes: o.notes,
    duration: o.duration ?? 1.4,
    kind: 'event',
    to: {
      ...(cam ? { camPos: cam.pos, camTarget: cam.target } : {}),
      ...(o.deer !== undefined ? { deer: o.deer } : {}),
      ui: { 'code.cur': o.line, lensIn: lens, lensOut: lens, ...(o.ui ?? {}) },
      anim: o.anim ?? {},
    },
    timing: {
      'ui.code.cur': [0, 0.03],
      'ui.lensIn': [0.03, 0.2],
      'ui.lensOut': [0.84, 1],
      camPos: [0.05, 0.45],
      camTarget: [0.05, 0.45],
      ...(o.timing ?? {}),
    },
  }
}
const lockClose = (t: [number, number]) => {
  lockFx++
  return { anim: { 'sem.mutex': 0, lock: 0, 'lock.fx': lockFx }, timing: { 'anim.sem.mutex': [t[0], t[0] + 0.02], 'anim.lock': t, 'anim.lock.fx': [t[0], 1] } as Partial<Record<TimingKey, [number, number]>> }
}
const lockOpen = (t: [number, number]) => {
  lockFx++
  return { anim: { 'sem.mutex': 1, lock: 1, 'lock.fx': lockFx }, timing: { 'anim.sem.mutex': [t[0], t[0] + 0.02], 'anim.lock': t, 'anim.lock.fx': [t[0], 1] } as Partial<Record<TimingKey, [number, number]>> }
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
  'signal.deer': 0,
  'sem.reindeer': 0,
  'sem.santa': 0,
  'sem.mutex': 1,
  lock: 1,
}

const c1 = lockClose([0.72, 0.85])
const o1 = lockOpen([0.3, 0.5])
const c9 = lockClose([0.72, 0.85])
const o9 = lockOpen([0.3, 0.5])

export const slide09: Slide = {
  id: 'reindeer-kodu',
  title: 'Reindeer Algoritması',
  narrator: 2,
  budget: 80,
  initial: { continue: true },
  steps: [
    {
      id: 'giris',
      label: 'Reindeer thread: kod',
      notes:
        'Şimdi geyiklerin koduna bakalım. Her geyik ayrı bir thread ve hepsi aynı kodu çalıştırıyor. ' +
        'Geyikler yeniden tatilde, Noel Baba uyuyor. İlk geyiği satır satır izleyeceğiz.',
      duration: 1.8,
      kind: 'slide',
      to: {
        camPos: CAM.barn.pos,
        camTarget: CAM.barn.target,
        deer: 0,
        ui: { 'fade2.in': 2, 'fade2.out': 2, 'fade2.text': 1, 'code.block': 2, 'code.cur': -1, semDock: 1, labels: 1, status: 1, 'semshow.elfTex': 0, 'semshow.santa': 1, 'semshow.reindeer': 1, 'semshow.mutex': 1 },
        anim: RESET_ANIM,
      },
      timing: {
        'ui.fade2.text': [0, 0.02],
        'ui.fade2.in': [0, 0.28],
        'ui.fade2.out': [0.55, 0.85],
        camPos: RESET_T,
        camTarget: RESET_T,
        deer: RESET_T,
        'ui.code.block': RESET_T,
        'ui.code.cur': RESET_T,
        'ui.semDock': RESET_T,
        'ui.semshow.elfTex': RESET_T,
        ...Object.fromEntries(Object.keys(RESET_ANIM).map((k) => [`anim.${k}`, RESET_T])),
      },
    },
    // ---------------- R1, satır satır ----------------
    line({
      id: 'r1-mutex',
      line: 0,
      label: 'R1 döner: mutex.wait()',
      notes: 'İlk geyik tatilden dönüyor ve önce kilidi alıyor: mutex 0. Bu sırada başka geyik sayaca dokunamaz.',
      duration: 2.0,
      deer: 1,
      anim: { 'deer.sub': 1, ...c1.anim },
      timing: { deer: [0.05, 0.7], 'anim.deer.sub': [0.7, 0.72], ...c1.timing },
    }),
    line({
      id: 'r1-inc',
      line: 2,
      label: 'reindeer += 1 → 1',
      notes: 'reindeer += 1: tahtadaki sayaç 1 oluyor. Kilit bizde olduğu için iki geyik aynı anda artırıp birbirinin işini bozamaz.',
      anim: { 'deer.sub': 0 },
      timing: { 'anim.deer.sub': [0.4, 0.42] },
    }),
    line({
      id: 'r1-if',
      line: 4,
      label: 'if reindeer == 9 → yanlış',
      notes: 'Dokuzuncu muyum? Hayır, 1 == 9 yanlış. santaSem.signal() satırı atlanır.',
      ui: { 'res.4': 2 },
      timing: { 'ui.res.4': [0.3, 0.32] },
    }),
    line({
      id: 'r1-unlock',
      line: 7,
      label: 'mutex.signal()',
      notes: 'Kilidi bırakıyor: mutex 1.',
      ...o1,
    }),
    line({
      id: 'r1-wait',
      line: 9,
      label: 'reindeerSem.wait() → bekler',
      notes: 'reindeerSem 0 olduğu için R1 burada bloklanıyor: ağılda bekliyor (mavi nokta).',
      ui: { 'res.4': 0 },
      timing: { 'ui.res.4': [0.05, 0.07] },
    }),
    // ---------------- R2–R8 ----------------
    line({
      id: 'r2-8',
      line: 9,
      label: 'R2 … R8 aynı yolu izler (8)',
      notes:
        'Diğer geyikler de aynı kodu çalıştırıyor: her biri kilidi alıp sayacı artırıyor, 9 olmadığını görüyor, ' +
        'kilidi bırakıp reindeerSem.wait()\'te bekliyor. Sayaç 8.',
      duration: 2.4,
      deer: 8,
      timing: { deer: [0.05, 0.95] },
    }),
    // ---------------- R9 ----------------
    line({
      id: 'r9-mutex',
      line: 0,
      label: 'R9 döner: mutex.wait()',
      notes: 'Dokuzuncu geyik geliyor ve kilidi alıyor.',
      duration: 1.8,
      deer: 9,
      anim: { 'deer.sub': 1, ...c9.anim },
      timing: { deer: [0.05, 0.7], 'anim.deer.sub': [0.7, 0.72], ...c9.timing },
    }),
    line({
      id: 'r9-inc',
      line: 2,
      label: 'reindeer += 1 → 9',
      notes: 'Sayaç 9.',
      anim: { 'deer.sub': 0, 'fx.deer': 1 },
      timing: { 'anim.deer.sub': [0.4, 0.42], 'anim.fx.deer': [0.42, 1] },
    }),
    line({
      id: 'r9-if',
      line: 4,
      label: 'if reindeer == 9 → doğru',
      notes: '9 == 9 doğru: Noel Baba\'yı uyandırma görevi bu geyikte.',
      ui: { 'res.4': 1 },
      timing: { 'ui.res.4': [0.3, 0.32] },
    }),
    line({
      id: 'r9-signal',
      line: 5,
      label: 'santaSem.signal()',
      notes: 'santaSem.signal(): sinyal barınaktan Noel Baba\'ya gidiyor, santaSem 1. Yalnızca dokuzuncu geyik bu satırı çalıştırır.',
      duration: 1.8,
      anim: { 'signal.deer': 1, 'sem.santa': 1 },
      timing: { 'anim.signal.deer': [0.25, 0.95], 'anim.sem.santa': [0.25, 0.27] },
    }),
    line({
      id: 'r9-unlock',
      line: 7,
      label: 'mutex.signal()',
      notes: 'Kilidi bırakıyor: mutex 1.',
      ...o9,
      ui: { 'res.4': 0 },
      timing: { ...o9.timing, 'ui.res.4': [0.9, 0.92] },
    }),
    line({
      id: 'hepsi-bekler',
      line: 9,
      label: 'Dokuzu da reindeerSem.wait() — Noel Baba kızağı hazırlar',
      notes:
        'Dokuz geyiğin hepsi reindeerSem.wait()\'te bekliyor. Bu sırada Noel Baba kendi kodunu çalıştırıyor (Slayt 8): ' +
        'uyanıyor, kızağı hazırlıyor ve reindeerSem.signal(9) ile dokuz izin gönderiyor; reindeer -= 9.',
      cam: 'wide',
      duration: 3.0,
      anim: {
        'santa.wake': 1,
        'sem.santa': 0,
        'santa.r': SANTA_NODE.sleigh,
        'sleigh.ready': 1,
        sig9: 1,
        'sem.reindeer': 9,
        'deer.sub': 9,
      },
      timing: {
        camPos: [0, 0.3],
        camTarget: [0, 0.3],
        'anim.santa.wake': [0.05, 0.25],
        'anim.sem.santa': [0.1, 0.12],
        'anim.santa.r': [0.2, 0.6],
        'anim.sleigh.ready': [0.55, 0.65],
        'anim.sig9': [0.62, 0.92],
        'anim.sem.reindeer': [0.62, 0.92],
        'anim.deer.sub': [0.94, 0.96],
      },
    }),
    line({
      id: 'getHitched',
      line: 11,
      label: 'getHitched()',
      notes:
        'Her geyik bir izin alıp reindeerSem.wait()\'ten geçiyor (reindeerSem 9 → 0) ve getHitched(): kızağa koşuluyor. ' +
        'Hiçbir geyik kızak hazırlanmadan geçemez; işte senkronizasyon bu.',
      cam: 'hitch',
      duration: 2.4,
      anim: { hitch: 1, 'sem.reindeer': 0 },
      timing: { 'anim.hitch': [0.2, 1], 'anim.sem.reindeer': [0.2, 0.95] },
    }),
  ],
}

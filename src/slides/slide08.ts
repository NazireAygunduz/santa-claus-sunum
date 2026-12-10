import type { Slide, Step, TimingKey, Vec3 } from '../engine/types'
import { NODE, SANTA_NODE } from '../scene/elfRoutes'

/**
 * SLAYT 8 — SANTA ALGORİTMASI  · 2. anlatıcı
 * Santa thread'inin kodu satır satır çalışır; her satırda dünya, sayaç tahtası,
 * kilit, semaphore rozetleri ve değişkenler birlikte değişir.
 *
 * Senaryo A (elf grubu):  wait (uyur) → 3 elf + santaSem.signal → wait geçer →
 *   mutex.wait → if reindeer>=9 ✗ → elif elves==3 ✓ → helpElves → mutex.signal → döngü
 * Senaryo B (dokuz geyik): 9 geyik + santaSem.signal → wait geçer → mutex.wait →
 *   if reindeer>=9 ✓ → prepareSleigh → reindeerSem.signal(9) → reindeer -= 9 → mutex.signal
 *
 * Arka planda olan (elf/geyik kodu, Slayt 9–10'da): elfler getHelp() sonrası
 * elves -= 1 ile işine döner, sonuncusu elfTex'i bırakır; geyikler reindeerSem.wait()'ten
 * geçip getHitched() yapar.
 */

const CAM: Record<string, { pos: Vec3; target: Vec3 }> = {
  room: { pos: [1.3, 2.65, 5.3], target: [0.9, 1.45, -1.2] },
  barn: { pos: [11.4, 3.4, 11.6], target: [12.7, 0.7, 5.8] },
  yard: { pos: [6.4, 3.3, 9.6], target: [2.2, 1.0, 3.2] },
  wide: { pos: [8.3, 7.6, 15.2], target: [8.6, 0.7, 4.9] },
  hitch: { pos: [6.6, 6.0, 11.6], target: [6.9, 0.6, 4.3] },
}

let lens = 0
/** Kod satırı adımı: büyüteç (artan sayaç çifti) + kamera + dünya değişiklikleri */
function line(o: {
  id: string
  line: number
  label: string
  notes: string
  cam?: keyof typeof CAM
  duration?: number
  ui?: Record<string, number>
  anim?: Record<string, number>
  deer?: number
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

const MUTEX_WAIT = { anim: { 'sem.mutex': 0, lock: 0, 'lock.fx': 1 } }
const MUTEX_SIGNAL = { anim: { 'sem.mutex': 1, lock: 1 } }

export const slide08: Slide = {
  id: 'santa-kodu',
  title: 'Santa Algoritması',
  narrator: 2,
  budget: 110,
  initial: { continue: true },
  steps: [
    {
      id: 'giris',
      label: 'Santa thread: kod',
      notes:
        'Şimdi Noel Baba\'nın kodu. Santa thread sonsuz bir döngüde çalışıyor. ' +
        'Her satırı çalıştırıp dünyada ne olduğuna bakacağız; sağdaki etiket o an çalışan satırı gösteriyor.',
      duration: 1.4,
      kind: 'text',
      to: {
        camPos: CAM.room.pos,
        camTarget: CAM.room.target,
        ui: { 'code.block': 1, 'code.cur': 0, labels: 1, status: 1 },
        anim: { 'lock.fx': 0 },
      },
      timing: { 'ui.code.block': [0, 0.02], 'ui.code.cur': [0, 0.02], 'ui.labels': [0.3, 0.9], 'ui.status': [0.3, 0.9], 'anim.lock.fx': [0, 0.02] },
    },
    // ---------------- Senaryo A: elf grubu ----------------
    line({
      id: 'a-wait',
      line: 1,
      label: 'santaSem.wait() → uyur (bloklandı)',
      notes: 'santaSem 0 olduğu için Noel Baba bu satırda bloklanır: uyuyor. Etiketteki ⏸ işareti bekleyen thread demek.',
    }),
    line({
      id: 'a-signal',
      line: 1,
      label: 'Üç elf geldi: santaSem.signal()',
      notes:
        'Bu arada elf kodu çalışıyor (Slayt 10): üç elf kapıya geldi, sayaç 3 oldu ve üçüncü elf santaSem.signal() yaptı. ' +
        'santaSem 1 oldu. Kırmızı ip (elfTex) de kapalı kaldı.',
      duration: 2.2,
      anim: {
        'e4.r': NODE.e4.queue,
        'e1.r': NODE.e1.queue2,
        'e2.r': NODE.e2.queue2,
        rope: 1,
        'sem.elfTex': 0,
        bell: 1,
        'sem.santa': 1,
      },
      timing: {
        'anim.e4.r': [0.05, 0.75],
        'anim.e1.r': [0.1, 0.8],
        'anim.e2.r': [0.15, 0.85],
        'anim.rope': [0.82, 0.92],
        'anim.sem.elfTex': [0.82, 0.84],
        'anim.bell': [0.85, 1],
        'anim.sem.santa': [0.88, 0.9],
      },
    }),
    line({
      id: 'a-wake',
      line: 1,
      label: 'santaSem.wait() geçer → uyanır',
      notes: 'Sinyal geldiği için santaSem.wait() geçer, değer yeniden 0 olur ve Noel Baba uyanır.',
      anim: { 'santa.wake': 1, 'sem.santa': 0 },
      timing: { 'anim.santa.wake': [0.2, 0.75], 'anim.sem.santa': [0.25, 0.27] },
    }),
    line({
      id: 'a-mutex',
      line: 3,
      label: 'mutex.wait() → kilidi alır',
      notes: 'Sayaçlara bakmadan önce kilidi alıyor: mutex 0. Artık başka hiçbir thread sayaçları değiştiremez.',
      ...MUTEX_WAIT,
      timing: { 'anim.sem.mutex': [0.3, 0.32], 'anim.lock': [0.3, 0.5], 'anim.lock.fx': [0.3, 0.9] },
    }),
    line({
      id: 'a-if',
      line: 5,
      label: 'if reindeer >= 9 → yanlış',
      notes: 'Önce geyiklere bakıyor: reindeer 0, 9\'dan küçük. Koşul yanlış, bu dal atlanır.',
      ui: { 'res.5': 2 },
      timing: { 'ui.res.5': [0.3, 0.32] },
    }),
    line({
      id: 'a-elif',
      line: 10,
      label: 'elif elves == 3 → doğru',
      notes: 'Sonra elflere bakıyor: elves 3. Koşul doğru.',
      ui: { 'res.10': 1 },
      timing: { 'ui.res.10': [0.3, 0.32] },
    }),
    line({
      id: 'a-help',
      line: 11,
      label: 'helpElves()',
      notes:
        'helpElves(): Noel Baba elflere yardım ediyor. Elfler de kendi getHelp() işlerini yapıyor; ' +
        'kitabın çözümünde bu ikisi aynı anda olur, birbirini beklemez.',
      duration: 1.6,
      anim: { 'e1.face': 2, 'e2.face': 2, 'e4.face': 2 },
      timing: { 'anim.e1.face': [0.4, 0.42], 'anim.e2.face': [0.45, 0.47], 'anim.e4.face': [0.5, 0.52] },
    }),
    line({
      id: 'a-unlock',
      line: 13,
      label: 'mutex.signal() → kilidi bırakır',
      notes: 'İş bitti, kilidi bırakıyor: mutex 1.',
      ...MUTEX_SIGNAL,
      timing: { 'anim.sem.mutex': [0.4, 0.42], 'anim.lock': [0.35, 0.6] },
    }),
    line({
      id: 'a-loop',
      line: 1,
      label: 'Döngü başa: yeniden uyur',
      notes:
        'Döngü başa dönüyor ve Noel Baba yine santaSem.wait()\'te uyuyor. Arka planda elfler işlerine dönüyor: ' +
        'her biri elves -= 1 yapıyor; sonuncusu çıkınca elfTex açılıyor (elf kodu, Slayt 10).',
      duration: 2.2,
      ui: { 'res.5': 0, 'res.10': 0 },
      anim: {
        'santa.wake': 0,
        'e1.r': NODE.e1.back2,
        'e2.r': NODE.e2.back2,
        'e4.r': NODE.e4.work,
        'e1.face': 0,
        'e2.face': 0,
        'e4.face': 0,
        rope: 0,
        'sem.elfTex': 1,
      },
      timing: {
        'ui.res.5': [0.05, 0.07],
        'ui.res.10': [0.05, 0.07],
        'anim.santa.wake': [0.15, 0.6],
        'anim.e1.r': [0.2, 0.9],
        'anim.e2.r': [0.24, 0.94],
        'anim.e4.r': [0.18, 0.88],
        'anim.rope': [0.45, 0.6],
        'anim.sem.elfTex': [0.45, 0.47],
      },
    }),
    // ---------------- Senaryo B: dokuz geyik ----------------
    line({
      id: 'b-signal',
      line: 1,
      label: 'Dokuz geyik döndü: santaSem.signal()',
      notes:
        'Şimdi geyik kodu çalışıyor (Slayt 9): geyikler tatilden dönüyor, sayaç 9 oluyor ve dokuzuncu geyik ' +
        'santaSem.signal() yapıyor. Geyikler reindeerSem.wait()\'te bekliyor.',
      cam: 'barn',
      duration: 2.4,
      deer: 9,
      anim: { 'sem.santa': 1, 'fx.deer': 1 },
      timing: { deer: [0.15, 0.85], 'anim.sem.santa': [0.86, 0.88], 'anim.fx.deer': [0.86, 1] },
    }),
    line({
      id: 'b-wake',
      line: 1,
      label: 'santaSem.wait() geçer → uyanır',
      notes: 'Sinyal Noel Baba\'yı uyandırıyor: santaSem.wait() geçer, değer 0.',
      cam: 'room',
      anim: { 'santa.wake': 1, 'sem.santa': 0 },
      timing: { 'anim.santa.wake': [0.35, 0.85], 'anim.sem.santa': [0.4, 0.42] },
    }),
    line({
      id: 'b-mutex',
      line: 3,
      label: 'mutex.wait() → kilidi alır',
      notes: 'Yine önce kilit: mutex 0.',
      ...MUTEX_WAIT,
      anim: { ...MUTEX_WAIT.anim, 'lock.fx': 2 },
      timing: { 'anim.sem.mutex': [0.3, 0.32], 'anim.lock': [0.3, 0.5], 'anim.lock.fx': [0.3, 0.9] },
    }),
    line({
      id: 'b-if',
      line: 5,
      label: 'if reindeer >= 9 → doğru',
      notes: 'reindeer 9: koşul doğru. Elfler de bekliyor olsaydı bile bu satır önce geldiği için geyikler önceliklidir.',
      ui: { 'res.5': 1 },
      timing: { 'ui.res.5': [0.3, 0.32] },
    }),
    line({
      id: 'b-prepare',
      line: 6,
      label: 'prepareSleigh()',
      notes: 'prepareSleigh(): Noel Baba kızağa gidiyor ve hazırlıyor. Kilit hâlâ onda.',
      cam: 'yard',
      duration: 2.4,
      anim: { 'santa.r': SANTA_NODE.sleigh, 'sleigh.ready': 1 },
      timing: { camPos: [0, 0.3], camTarget: [0, 0.3], 'anim.santa.r': [0.1, 0.8], 'anim.sleigh.ready': [0.75, 1] },
    }),
    line({
      id: 'b-signal9',
      line: 7,
      label: 'reindeerSem.signal(9)',
      notes: 'reindeerSem.signal(9): dokuz ayrı izin. reindeerSem 9 oluyor; bekleyen her geyik bir izin alıp geçebilir.',
      cam: 'wide',
      duration: 1.8,
      anim: { sig9: 1, 'sem.reindeer': 9 },
      timing: { 'anim.sig9': [0.3, 0.92], 'anim.sem.reindeer': [0.3, 0.92] },
    }),
    line({
      id: 'b-sub',
      line: 8,
      label: 'reindeer -= 9 (geyikler koşulur)',
      notes:
        'reindeer -= 9: tahtadaki sayaç 0. Bu sırada geyikler reindeerSem.wait()\'ten geçip getHitched() yapıyor; ' +
        'her geçiş reindeerSem\'i 1 azaltıyor: 9 → 0.',
      cam: 'hitch',
      duration: 2.2,
      anim: { 'deer.sub': 9, hitch: 1, 'sem.reindeer': 0 },
      timing: { 'anim.deer.sub': [0.2, 0.24], 'anim.hitch': [0.25, 1], 'anim.sem.reindeer': [0.25, 0.95] },
    }),
    line({
      id: 'b-unlock',
      line: 13,
      label: 'mutex.signal() → döngü başa',
      notes:
        'Kilidi bırakıyor (mutex 1) ve döngü başa dönüyor. Santa algoritmasının tamamı bu: uyu, uyan, kilitle, önce geyiklere sonra elflere bak, kilidi bırak.',
      cam: 'yard',
      ...MUTEX_SIGNAL,
      ui: { 'res.5': 0 },
      timing: { 'anim.sem.mutex': [0.4, 0.42], 'anim.lock': [0.35, 0.6], 'ui.res.5': [0.9, 0.92] },
    }),
  ],
}

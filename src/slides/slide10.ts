import type { Slide, Step, TimingKey, Vec3 } from '../engine/types'
import { NODE } from '../scene/elfRoutes'

/**
 * SLAYT 10 — ELF ALGORİTMASI  · 2. anlatıcı
 *   elfTex.wait(); mutex.wait(); elves += 1
 *   if elves == 3: santaSem.signal()  else: elfTex.signal()
 *   mutex.signal(); getHelp()
 *   mutex.wait(); elves -= 1; if elves == 0: elfTex.signal(); mutex.signal()
 *
 * E1 satır satır, E2 hızlı, E3 grubu tamamlar (ip kapalı kalır), E4 elfTex.wait()'te
 * bloklanır; üçlü getHelp() sonrası ayrılır, SON elf elfTex'i açar ve E4 geçer.
 * Kırmızı ip = elfTex (kapalı = 0). ui.actor = kodu o an yürüten elf (1–4).
 */

const CAM: Record<string, { pos: Vec3; target: Vec3 }> = {
  door: { pos: [1.0, 2.8, 5.8], target: [0.4, 1.2, -1.0] },
  help: { pos: [2.0, 2.6, 5.4], target: [1.5, 1.3, -0.8] },
}

let lens = 200
let lockFx = 6 // Slayt 9'un son değeri
function line(o: {
  id: string
  line: number
  actor: number
  label: string
  notes: string
  cam?: keyof typeof CAM
  duration?: number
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
    duration: o.duration ?? 1.3,
    kind: 'event',
    to: {
      ...(cam ? { camPos: cam.pos, camTarget: cam.target } : {}),
      ui: { 'code.cur': o.line, actor: o.actor, lensIn: lens, lensOut: lens, ...(o.ui ?? {}) },
      anim: o.anim ?? {},
    },
    timing: {
      'ui.code.cur': [0, 0.03],
      'ui.actor': [0, 0.03],
      'ui.lensIn': [0.03, 0.2],
      'ui.lensOut': [0.84, 1],
      camPos: [0.05, 0.45],
      camTarget: [0.05, 0.45],
      ...(o.timing ?? {}),
    },
  }
}
type T = Partial<Record<TimingKey, [number, number]>>
const lock = (closed: boolean, t: [number, number]) => {
  lockFx++
  return {
    anim: { 'sem.mutex': closed ? 0 : 1, lock: closed ? 0 : 1, 'lock.fx': lockFx },
    timing: { 'anim.sem.mutex': [t[0], t[0] + 0.02], 'anim.lock': t, 'anim.lock.fx': [t[0], 1] } as T,
  }
}
const rope = (closed: boolean, t: [number, number]) => ({
  anim: { rope: closed ? 1 : 0, 'sem.elfTex': closed ? 0 : 1 },
  timing: { 'anim.rope': t, 'anim.sem.elfTex': [t[0], t[0] + 0.02] } as T,
})

const RESET_T: [number, number] = [0.3, 0.32]
const RESET_ANIM: Record<string, number> = {
  'e1.r': 0,
  'e2.r': 0,
  'e3.r': 0,
  'e4.r': 0,
  'e1.face': 0,
  'e2.face': 0,
  'e3.face': 0,
  'e4.face': 0,
  'q.e1': 0,
  'q.e2': 0,
  'q.e3': 0,
  rope: 0,
  'sem.elfTex': 1,
  'sem.mutex': 1,
  lock: 1,
  'sem.santa': 0,
  'santa.wake': 0,
  'santa.r': 0,
  'sleigh.ready': 0,
  hitch: 0,
  'deer.sub': 0,
  sig9: 0,
  'sem.reindeer': 0,
  bell: 0,
  'fx.full': 0,
  signal: 0,
  'signal.deer': 0,
  'blk.e4': 0,
}
const RESET_UI: Record<string, number> = {
  'code.block': 3,
  'code.cur': -1,
  actor: 0,
  semDock: 0,
  'semshow.reindeer': 0,
  'semshow.elfTex': 1,
  'semshow.santa': 1,
  'semshow.mutex': 1,
  'res.3': 0,
  'res.13': 0,
}

const L1 = lock(true, [0.3, 0.5])
const O1 = lock(false, [0.4, 0.6])
const L3 = lock(true, [0.3, 0.5])
const O3 = lock(false, [0.3, 0.5])
const L1b = lock(true, [0.1, 0.3])
const O1b = lock(false, [0.5, 0.7])
const L3b = lock(true, [0.1, 0.3])
const O3b = lock(false, [0.3, 0.5])

export const slide10: Slide = {
  id: 'elf-kodu',
  title: 'Elf Algoritması',
  narrator: 2,
  budget: 110,
  initial: { continue: true },
  steps: [
    {
      id: 'giris',
      label: 'Elf thread: kod',
      notes:
        'Son olarak elflerin kodu. İki yarısı var: gelirken (kuyruğa katılma) ve ayrılırken. ' +
        'Kırmızı ip elfTex: kapalıysa yeni elf giremez. Dört elfi izleyeceğiz.',
      duration: 1.8,
      kind: 'slide',
      to: {
        camPos: CAM.door.pos,
        camTarget: CAM.door.target,
        deer: 0,
        ui: { 'fade2.in': 3, 'fade2.out': 3, 'fade2.text': 2, labels: 1, status: 1, ...RESET_UI },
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
    // ---------------- E1 gelir (satır satır) ----------------
    line({
      id: 'e1-tex',
      line: 0,
      actor: 1,
      label: 'E1: elfTex.wait() → ipten geçer',
      notes: 'E1\'in oyuncağı bozuldu. elfTex 1, kapı açık: geçiyor ve ipi arkasından kapatıyor (elfTex 0).',
      duration: 2.0,
      anim: { 'e1.r': 4.5, 'q.e1': 1, 'e1.face': 1, ...rope(true, [0.8, 0.95]).anim },
      timing: { 'anim.e1.r': [0.1, 0.78], 'anim.q.e1': [0.05, 0.2], 'anim.e1.face': [0.05, 0.08], ...rope(true, [0.8, 0.95]).timing },
    }),
    line({ id: 'e1-mutex', line: 1, actor: 1, label: 'E1: mutex.wait()', notes: 'Sayaca dokunmadan önce kilidi alıyor: mutex 0.', ...L1 }),
    line({
      id: 'e1-inc',
      line: 2,
      actor: 1,
      label: 'E1: elves += 1 → 1',
      notes: 'Kuyruğa katılıyor: elves 1.',
      anim: { 'e1.r': NODE.e1.queue },
      timing: { 'anim.e1.r': [0.2, 0.7] },
    }),
    line({
      id: 'e1-if',
      line: 3,
      actor: 1,
      label: 'E1: if elves == 3 → yanlış',
      notes: '1 == 3 yanlış: grup henüz tamam değil.',
      ui: { 'res.3': 2 },
      timing: { 'ui.res.3': [0.3, 0.32] },
    }),
    line({
      id: 'e1-else',
      line: 6,
      actor: 1,
      label: 'E1: else → elfTex.signal()',
      notes: 'else dalı: elfTex.signal() ile ip yeniden açılıyor; sıradaki elf gelebilir.',
      ...rope(false, [0.35, 0.55]),
    }),
    line({
      id: 'e1-unlock',
      line: 7,
      actor: 1,
      label: 'E1: mutex.signal()',
      notes: 'Kilidi bırakıyor: mutex 1.',
      ...O1,
      ui: { 'res.3': 0 },
      timing: { ...O1.timing, 'ui.res.3': [0.9, 0.92] },
    }),
    line({
      id: 'e1-help',
      line: 9,
      actor: 1,
      label: 'E1: getHelp()',
      notes:
        'E1 getHelp() satırına geçiyor. Dikkat: kitabın çözümünde elf burada Noel Baba\'yı beklemez; ' +
        'grubun tamamlanmasını da beklemez. Bunu çözümün bir özelliği olarak not edelim.',
    }),
    // ---------------- E2 ----------------
    line({
      id: 'e2',
      line: 9,
      actor: 2,
      label: 'E2 aynı yolu izler (elves 2)',
      notes: 'E2 de aynı satırlardan geçiyor: ipten geçer, kilitler, elves 2, koşul yanlış, ipi ve kilidi bırakır.',
      duration: 1.8,
      anim: { 'e2.r': NODE.e2.queue, 'q.e2': 1, 'e2.face': 1 },
      timing: { 'anim.e2.r': [0.1, 0.9], 'anim.q.e2': [0.05, 0.2], 'anim.e2.face': [0.05, 0.08] },
    }),
    // ---------------- E3 grubu tamamlar ----------------
    line({
      id: 'e3-tex',
      line: 0,
      actor: 3,
      label: 'E3: elfTex.wait() → ipten geçer',
      notes: 'E3 geliyor; ip açık, geçiyor ve ipi kapatıyor.',
      duration: 1.6,
      anim: { 'e3.r': 1.7, 'q.e3': 1, 'e3.face': 1, ...rope(true, [0.75, 0.92]).anim },
      timing: { 'anim.e3.r': [0.1, 0.72], 'anim.q.e3': [0.05, 0.2], 'anim.e3.face': [0.05, 0.08], ...rope(true, [0.75, 0.92]).timing },
    }),
    line({ id: 'e3-mutex', line: 1, actor: 3, label: 'E3: mutex.wait()', notes: 'Kilidi alıyor.', ...L3 }),
    line({
      id: 'e3-inc',
      line: 2,
      actor: 3,
      label: 'E3: elves += 1 → 3',
      notes: 'elves 3!',
      anim: { 'e3.r': NODE.e3.queue, 'fx.full': 1 },
      timing: { 'anim.e3.r': [0.2, 0.6], 'anim.fx.full': [0.6, 1] },
    }),
    line({
      id: 'e3-if',
      line: 3,
      actor: 3,
      label: 'E3: if elves == 3 → doğru',
      notes: '3 == 3 doğru: grup tamamlandı.',
      ui: { 'res.3': 1 },
      timing: { 'ui.res.3': [0.3, 0.32] },
    }),
    line({
      id: 'e3-signal',
      line: 4,
      actor: 3,
      label: 'E3: santaSem.signal() → zil',
      notes: 'santaSem.signal(): zil çalıyor ve sinyal Noel Baba\'ya gidiyor (santaSem 1). else dalı çalışmadığı için ip KAPALI kalıyor.',
      duration: 1.8,
      anim: { bell: 1, signal: 1, 'sem.santa': 1 },
      timing: { 'anim.bell': [0.25, 0.6], 'anim.signal': [0.3, 0.95], 'anim.sem.santa': [0.3, 0.32] },
    }),
    line({
      id: 'e3-unlock',
      line: 7,
      actor: 3,
      label: 'E3: mutex.signal() (ip kapalı kalır)',
      notes: 'Kilidi bırakıyor ama elfTex hâlâ 0: grup kapısı kapalı. Yeni elf bu üçlü bitene kadar giremez.',
      ...O3,
      ui: { 'res.3': 0 },
      timing: { ...O3.timing, 'ui.res.3': [0.9, 0.92] },
    }),
    // ---------------- E4 bloklanır ----------------
    line({
      id: 'e4-blocked',
      line: 0,
      actor: 4,
      label: 'E4: elfTex.wait() → bekler ⏸',
      notes: 'Dördüncü elf geliyor ama elfTex 0: elfTex.wait()\'te bloklanıyor. Sayaç hâlâ 3.',
      duration: 1.8,
      anim: { 'e4.r': NODE.e4.wait, 'blk.e4': 1, 'e4.face': 3 },
      timing: { 'anim.e4.r': [0.1, 0.8], 'anim.blk.e4': [0.78, 0.8], 'anim.e4.face': [0.78, 0.8] },
    }),
    // ---------------- yardım ----------------
    line({
      id: 'help',
      line: 9,
      actor: 0,
      label: 'Üçlü: getHelp() · Noel Baba: helpElves()',
      notes:
        'Üç elf getHelp() ile yardım alıyor. Noel Baba da zil sayesinde uyandı (santaSem.wait() geçti, santaSem 0) ' +
        've kendi kodunda helpElves() çalıştırıyor. İkisi aynı anda oluyor.',
      cam: 'help',
      duration: 2.2,
      anim: { 'e1.r': NODE.e1.help, 'e2.r': NODE.e2.help, 'e3.r': NODE.e3.help, 'santa.wake': 1, 'sem.santa': 0 },
      timing: {
        'anim.e1.r': [0.15, 0.75],
        'anim.e2.r': [0.2, 0.85],
        'anim.e3.r': [0.25, 0.95],
        'anim.santa.wake': [0.1, 0.5],
        'anim.sem.santa': [0.2, 0.22],
      },
    }),
    // ---------------- ayrılış ----------------
    line({
      id: 'e1-leave',
      line: 12,
      actor: 1,
      label: 'E1: mutex.wait(); elves -= 1 → 2',
      notes: 'E1\'in işi bitti. Kilidi alıyor ve gruptan ayrılıyor: elves 2. Mutlu şekilde tezgâhına dönüyor.',
      cam: 'door',
      duration: 1.8,
      anim: { ...L1b.anim, 'e1.r': NODE.e1.back, 'e1.face': 2, 'q.e1': 0 },
      timing: { ...L1b.timing, 'anim.e1.r': [0.3, 1], 'anim.e1.face': [0.3, 0.32], 'anim.q.e1': [0.3, 0.45] },
    }),
    line({
      id: 'e1-leave-if',
      line: 15,
      actor: 1,
      label: 'E1: if elves == 0 → yanlış; mutex.signal()',
      notes: '2 == 0 yanlış: E1 son ayrılan değil, ipi açmaz. Kilidi bırakıyor.',
      ui: { 'res.13': 2 },
      ...O1b,
      timing: { 'ui.res.13': [0.1, 0.12], ...O1b.timing },
    }),
    line({
      id: 'e2-leave',
      line: 15,
      actor: 2,
      label: 'E2 ayrılır (elves 1)',
      notes: 'E2 de aynı şekilde ayrılıyor: elves 1. O da son değil.',
      duration: 1.8,
      ui: { 'res.13': 0 },
      anim: { 'e2.r': NODE.e2.back, 'e2.face': 2, 'q.e2': 0 },
      timing: { 'ui.res.13': [0.05, 0.07], 'anim.e2.r': [0.1, 1], 'anim.e2.face': [0.1, 0.12], 'anim.q.e2': [0.1, 0.25] },
    }),
    line({
      id: 'e3-leave',
      line: 12,
      actor: 3,
      label: 'E3: mutex.wait(); elves -= 1 → 0',
      notes: 'E3 ayrılıyor: elves 0.',
      duration: 1.8,
      anim: { ...L3b.anim, 'e3.r': NODE.e3.back, 'e3.face': 2, 'q.e3': 0 },
      timing: { ...L3b.timing, 'anim.e3.r': [0.3, 1], 'anim.e3.face': [0.3, 0.32], 'anim.q.e3': [0.3, 0.45] },
    }),
    line({
      id: 'e3-leave-if',
      line: 13,
      actor: 3,
      label: 'E3: if elves == 0 → doğru',
      notes: '0 == 0 doğru: gruptan son ayrılan E3.',
      ui: { 'res.13': 1 },
      timing: { 'ui.res.13': [0.3, 0.32] },
    }),
    line({
      id: 'e3-open',
      line: 14,
      actor: 3,
      label: 'E3: elfTex.signal() → E4 geçer',
      notes:
        'Son elf grup kapısını açıyor: elfTex.signal(). Bekleyen E4 artık geçebilir ve yeni grubun ilk üyesi oluyor (elves 1). ' +
        'Gruplar böylece birbirine karışmaz.',
      duration: 2.2,
      anim: { ...rope(false, [0.2, 0.4]).anim, 'blk.e4': 0, 'e4.r': NODE.e4.queue, 'e4.face': 0 },
      timing: { ...rope(false, [0.2, 0.4]).timing, 'anim.blk.e4': [0.35, 0.37], 'anim.e4.r': [0.4, 1], 'anim.e4.face': [0.35, 0.37] },
    }),
    line({
      id: 'e3-unlock',
      line: 15,
      actor: 3,
      label: 'E3: mutex.signal()',
      notes:
        'Kilidi bırakıyor. Elf algoritması bu kadar: gruplar üçer üçer kurulur, üçüncü elf Noel Baba\'yı uyandırır, ' +
        'son ayrılan elf kapıyı yeni gruba açar. Noel Baba da yeniden uyuyor.',
      ...O3b,
      ui: { 'res.13': 0 },
      anim: { ...O3b.anim, 'santa.wake': 0 },
      timing: { ...O3b.timing, 'ui.res.13': [0.9, 0.92], 'anim.santa.wake': [0.4, 0.95] },
    }),
  ],
}

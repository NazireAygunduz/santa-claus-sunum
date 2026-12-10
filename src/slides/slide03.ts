import type { Slide } from '../engine/types'
import { NODE } from '../scene/elfRoutes'

/**
 * SLAYT 3 — ÜÇ KÜÇÜK ELF
 * Slayt 2'nin son karesinden devam eder. Elflerin konumu `anim['eN.r']`
 * (rota düğümü) ile sürülür; sayaç bu konumlardan türetilir (elves değişkeni).
 *
 * Görsel eşleşmeler (teknik bölümde açıklanacak):
 *   kuyruğa varış         → elves += 1
 *   3. elf / zil          → santaSem.signal()
 *   kırmızı ip bariyer    → elfTex (3. elf tutar; grup boşalınca bırakılır)
 *   Noel Baba'ya sinyal   → santaSem.wait()'ten çıkış
 *   yardım noktasından ayrılış → elves -= 1
 *
 * Not: Elfler odaya Noel Baba uyanırken EŞ ZAMANLI girer; algoritma getHelp()'in
 * helpElves()'i beklemesini garanti etmez, animasyon da bunu ima etmez.
 *
 * Çıkış (Slayt 4 için): e1–e3 tezgâhlarında, e4 kapının önünde (1/3),
 * Noel Baba yeniden uyuyor, ip açık, sayaç görünür.
 */
export const slide03: Slide = {
  id: 'uc-elf',
  title: 'Üç Küçük Elf',
  narrator: 1,
  budget: 80,
  initial: { continue: true },
  steps: [
    {
      id: 'elf1',
      label: 'İlk elf sorun yaşıyor (1/3)',
      notes:
        'Bir elfin treni bozuldu; tek başına çözemiyor. Noel Baba\'nın kapısına gidiyor. ' +
        'Sayaç 1/3. Ama Noel Baba uyumaya devam ediyor: bir elf için uyandırılmıyor.',
      duration: 2.2,
      kind: 'event',
      to: {
        camPos: [-1.5, 2.45, 5.0],
        camTarget: [-1.4, 0.75, -0.9],
        ui: { 'wake.elves': 0, 'wake.deer': 0, 'wake.question': 0, 'cond.elves': 0, 'cond.or': 0, 'cond.deer': 0, 'counter.elves': 1 },
        anim: { 'q.e1': 1, 'e1.face': 1, 'e1.r': NODE.e1.queue },
      },
      camVia: [{ pos: [1.2, 2.6, 6.2], target: [0.6, 1.2, -0.8] }],
      timing: {
        camPos: [0, 0.45],
        camTarget: [0, 0.45],
        'ui.wake.elves': [0, 0.2],
        'ui.wake.deer': [0, 0.2],
        'ui.wake.question': [0, 0.15],
        'ui.cond.elves': [0, 0.15],
        'ui.cond.or': [0, 0.15],
        'ui.cond.deer': [0, 0.15],
        'ui.counter.elves': [0.3, 0.5],
        'anim.q.e1': [0.22, 0.38],
        'anim.e1.face': [0.2, 0.24],
        'anim.e1.r': [0.42, 1],
      },
    },
    {
      id: 'elf2',
      label: 'İkinci elf geliyor (2/3)',
      notes: 'İkinci elfin ayıcığında bir sorun var. O da kapıya geliyor: 2/3. Noel Baba hâlâ uyuyor.',
      duration: 1.8,
      kind: 'event',
      to: { anim: { 'q.e2': 1, 'e2.face': 1, 'e2.r': NODE.e2.queue } },
      timing: { 'anim.q.e2': [0, 0.18], 'anim.e2.face': [0, 0.05], 'anim.e2.r': [0.2, 1] },
    },
    {
      id: 'elf3',
      label: 'Üçüncü elf: 3/3, zil çalıyor',
      notes:
        'Üçüncü elf de geliyor: 3/3! Grup tamamlandı ve zil çalıyor. ' +
        'Kırmızı ip de kapandı: bu grup artık dolu, yeni elf alınmıyor.',
      duration: 2.0,
      kind: 'event',
      to: {
        camPos: [1.0, 2.15, 3.9],
        camTarget: [-0.55, 0.95, -0.75],
        anim: { 'q.e3': 1, 'e3.face': 1, 'e3.r': NODE.e3.queue, 'fx.full': 1, bell: 1, rope: 1 },
      },
      timing: {
        'anim.q.e3': [0, 0.15],
        'anim.e3.face': [0, 0.05],
        'anim.e3.r': [0.12, 0.66],
        'anim.fx.full': [0.66, 1],
        'anim.bell': [0.68, 1],
        'anim.rope': [0.7, 0.92],
      },
    },
    {
      id: 'uyanis',
      label: 'Noel Baba uyanıyor',
      notes:
        'Zilden Noel Baba\'ya altın bir sinyal gidiyor ve Noel Baba uyanıyor. ' +
        'Elfler de bu sırada içeri giriyor. Dikkat: elfler Noel Baba\'nın uyanmasını beklemiyor; ' +
        'iki iş aynı anda oluyor. (Teknik bölümde bunun nedenini göreceğiz.)',
      duration: 2.2,
      kind: 'event',
      to: {
        camPos: [1.5, 2.1, 4.6],
        camTarget: [1.7, 1.38, -0.75],
        anim: { signal: 1, 'santa.wake': 1, 'e1.r': NODE.e1.help, 'e2.r': NODE.e2.help, 'e3.r': NODE.e3.help },
      },
      timing: {
        camPos: [0.05, 0.5],
        camTarget: [0.05, 0.5],
        'anim.signal': [0, 0.45],
        'anim.santa.wake': [0.32, 0.9],
        'anim.e1.r': [0.35, 0.85],
        'anim.e2.r': [0.42, 0.93],
        'anim.e3.r': [0.5, 1],
      },
    },
    {
      id: 'elf4',
      label: 'Dördüncü elf bekliyor',
      notes:
        'Üç elf yardım alırken dördüncü bir elf geliyor. Ama ip kapalı: mevcut üçlü grup bitmeden ' +
        'yeni elf kuyruğa giremez. Sayaç hâlâ 3/3, dördüncü elf sayılmıyor.',
      duration: 1.8,
      kind: 'event',
      to: {
        camPos: [2.3, 2.55, 5.3],
        camTarget: [0.45, 1.0, -0.6],
        ui: { 'note.wait': 1 },
        anim: { 'e4.r': NODE.e4.wait, 'e4.face': 3 },
      },
      timing: { camPos: [0, 0.5], camTarget: [0, 0.5], 'anim.e4.r': [0, 0.72], 'anim.e4.face': [0.68, 0.72], 'ui.note.wait': [0.72, 1] },
    },
    {
      id: 'grup-bitti',
      label: 'Grup tamamlanıyor, yeni grup (1/3)',
      notes:
        'Yardım bitti; elfler mutlu şekilde işlerine dönüyor ve sayaç sıfıra iniyor. Son elf de çıkınca ip açılıyor. ' +
        'Dördüncü elf artık yeni grubun İLK üyesi: 1/3. Noel Baba yeniden uykuya dalıyor.',
      duration: 2.6,
      kind: 'event',
      to: {
        camPos: [-0.8, 2.75, 6.6],
        camTarget: [-0.6, 0.95, -0.9],
        ui: { 'note.wait': 0, 'note.groups': 1 },
        anim: {
          'e1.face': 2,
          'e2.face': 2,
          'e3.face': 2,
          'q.e1': 0,
          'q.e2': 0,
          'q.e3': 0,
          'e1.r': NODE.e1.back,
          'e2.r': NODE.e2.back,
          'e3.r': NODE.e3.back,
          rope: 0,
          'e4.r': NODE.e4.queue,
          'e4.face': 0,
          'santa.wake': 0,
        },
      },
      timing: {
        camPos: [0, 0.5],
        camTarget: [0, 0.5],
        'ui.note.wait': [0, 0.1],
        'anim.e1.face': [0, 0.04],
        'anim.e2.face': [0, 0.04],
        'anim.e3.face': [0, 0.04],
        'anim.q.e1': [0.05, 0.25],
        'anim.q.e2': [0.05, 0.25],
        'anim.q.e3': [0.05, 0.25],
        'anim.e1.r': [0.06, 0.75],
        'anim.e2.r': [0.1, 0.8],
        'anim.e3.r': [0.14, 0.7],
        'anim.rope': [0.3, 0.42],
        'anim.e4.face': [0.4, 0.43],
        'anim.e4.r': [0.42, 0.85],
        'anim.santa.wake': [0.55, 0.95],
        'ui.note.groups': [0.82, 1],
      },
    },
  ],
}

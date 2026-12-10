import type { Slide } from '../engine/types'
import { NODE, SANTA_NODE } from '../scene/elfRoutes'

/**
 * SLAYT 5 — BÜYÜK ÇATIŞMA
 * Slayt 4'ün son karesinden başlar; ilk adımdaki kararma geçişinin altında
 * sahne "bir sonraki Noel gecesi"ne sıfırlanır (Noel Baba koltukta uyuyor,
 * geyikler tatilde, kapıda 1 elf bekliyor).
 *
 * Algoritma:
 *   3. elf → santaSem.signal()   ve   9. geyik → santaSem.signal()
 *   santaSem iki kez sinyallenir; Noel Baba ilk uyanışında
 *     if reindeer >= 9: prepareSleigh() …      ← önce bu
 *     elif elves == 3: helpElves()
 *   kontrol eder. Elfler kilitli DEĞİLDİR; bekleyen, Noel Baba'nın ilgisidir
 *   (santaSem'deki ikinci sinyal bir sonraki uyanışta işlenir).
 *
 * Çıkış (Slayt 6 için): Noel Baba kızakta, 9 geyik koşulu (0/9), kapıda 3 elf (3/3),
 * özet kartı görünür.
 */

const SANTA_CAM = { pos: [2.6, 2.1, 3.95] as [number, number, number], target: [2.6, 1.68, -0.9] as [number, number, number] }

export const slide05: Slide = {
  id: 'catisma',
  title: 'Büyük Çatışma',
  narrator: 1,
  budget: 60,
  initial: { continue: true },
  steps: [
    {
      id: 'yeni-gece',
      label: 'Bir sonraki Noel gecesi',
      notes:
        'Bir yıl geçti. Noel Baba yine koltuğunda uyuyor, geyikler tatilde, ' +
        'kapıda geçen seferden kalan bir elf bekliyor (1/3).',
      duration: 1.8,
      kind: 'slide',
      to: {
        camPos: SANTA_CAM.pos,
        camTarget: SANTA_CAM.target,
        deer: 0,
        ui: { 'fade.in': 1, 'fade.out': 1, 'note.sleigh': 0, 'counter.deer': 0 },
        anim: {
          'santa.r': 0,
          'santa.wake': 0,
          'sleigh.ready': 0,
          hitch: 0,
          sig9: 0,
          'deer.sub': 0,
          'fx.deer': 0,
          'deer.cheer': 0,
          'signal.deer': 0,
          bell: 0,
          'fx.full': 0,
          'e1.face': 0,
          'e2.face': 0,
          'e3.face': 0,
        },
      },
      timing: {
        'ui.fade.in': [0, 0.3],
        'ui.fade.out': [0.62, 1],
        camPos: [0.32, 0.34],
        camTarget: [0.32, 0.34],
        deer: [0.32, 0.34],
        'ui.note.sleigh': [0, 0.3],
        'ui.counter.deer': [0, 0.3],
        'anim.santa.r': [0.32, 0.34],
        'anim.santa.wake': [0.32, 0.34],
        'anim.sleigh.ready': [0.32, 0.34],
        'anim.hitch': [0.32, 0.34],
        'anim.sig9': [0.32, 0.34],
        'anim.deer.sub': [0.32, 0.34],
        'anim.fx.deer': [0.32, 0.34],
        'anim.deer.cheer': [0.32, 0.34],
        'anim.signal.deer': [0.32, 0.34],
        'anim.bell': [0.32, 0.34],
        'anim.fx.full': [0.32, 0.34],
        'anim.e1.face': [0.32, 0.34],
        'anim.e2.face': [0.32, 0.34],
        'anim.e3.face': [0.32, 0.34],
      },
    },
    {
      id: 'iki-grup',
      label: 'İki grup aynı anda hazır: 3/3 ve 9/9',
      notes:
        'Bu kez iki şey aynı anda oluyor. Solda elfler: iki elf daha geliyor, 3/3. ' +
        'Sağda geyikler tatilden dönüyor: 9/9. İki grup da Noel Baba\'ya ihtiyaç duyuyor.',
      duration: 2.6,
      kind: 'event',
      to: {
        deer: 9,
        ui: { split: 1, 'counter.split': 1, 'counter.elves': 1, 'counter.deer': 1 },
        anim: {
          'e1.r': NODE.e1.queue2,
          'e2.r': NODE.e2.queue2,
          'e1.face': 1,
          'e2.face': 1,
          rope: 1,
          bell: 1,
          'fx.full': 1,
          'fx.deer': 1,
        },
      },
      timing: {
        'ui.split': [0, 0.3],
        'ui.counter.split': [0, 0.05],
        'ui.counter.elves': [0.2, 0.4],
        'ui.counter.deer': [0.2, 0.4],
        'anim.e1.face': [0.2, 0.24],
        'anim.e2.face': [0.24, 0.28],
        'anim.e1.r': [0.25, 0.85],
        'anim.e2.r': [0.3, 0.92],
        deer: [0.25, 0.95],
        'anim.rope': [0.9, 0.98],
        'anim.bell': [0.88, 1],
        'anim.fx.full': [0.88, 1],
        'anim.fx.deer': [0.93, 1],
      },
    },
    {
      id: 'iki-sinyal',
      label: 'İki sinyal aynı anda',
      notes:
        'Üçüncü elf de dokuzuncu geyik de Noel Baba\'ya sinyal gönderiyor. İki sinyal neredeyse aynı anda geliyor ' +
        've Noel Baba uyanıyor. Ama aynı anda iki işi yapamaz.',
      duration: 1.8,
      kind: 'event',
      to: { anim: { 'sig.elves': 1, 'sig.deer': 1, 'santa.wake': 1 } },
      timing: { 'anim.sig.elves': [0, 0.68], 'anim.sig.deer': [0.04, 0.72], 'anim.santa.wake': [0.6, 1] },
    },
    {
      id: 'soru',
      label: 'Noel Baba önce kimle ilgilenecek?',
      notes: 'Soralım: Noel Baba önce kimle ilgilenmeli? (Dinleyicilere kısa bir süre verin.)',
      duration: 0.6,
      kind: 'text',
      to: { ui: { 'conflict.q': 1 } },
    },
    {
      id: 'oncelik',
      label: 'Öncelik: ren geyikleri',
      notes:
        'Cevap: ren geyikleri! Kızak Noel gecesi yola çıkmalı; bu yüzden geyiklerin önceliği var. ' +
        'Elflerin isteği sırada bekliyor.',
      duration: 1.2,
      kind: 'event',
      to: { ui: { 'conflict.q': 0, prio: 1, 'prio.label': 1 } },
      timing: { 'ui.conflict.q': [0, 0.25], 'ui.prio': [0.2, 0.8], 'ui.prio.label': [0.4, 0.9] },
    },
    {
      id: 'geyikler-once',
      label: 'Önce geyikler, elfler sırada',
      notes:
        'Noel Baba önce kızağı hazırlıyor, dokuz geyiğe sinyal veriyor ve geyikler koşuluyor. ' +
        'Elfler sayacı hâlâ 3/3: onların isteği, Noel Baba bir sonraki uyandığında ele alınacak. ' +
        '(Algoritmada elfler kilitli değildir; bekleyen, Noel Baba\'nın ilgisidir.)',
      duration: 3.0,
      kind: 'event',
      to: {
        camPos: [5.0, 6.2, 15.5],
        camTarget: [5.4, 0.8, 2.4],
        ui: { split: 0, 'prio.label': 0, prio: 0, 'note.elvesq': 1 },
        anim: { 'santa.r': SANTA_NODE.sleigh, 'sleigh.ready': 1, sig9: 1, 'deer.sub': 9, hitch: 1 },
      },
      timing: {
        camPos: [0, 0.3],
        camTarget: [0, 0.3],
        'ui.split': [0, 0.22],
        'ui.prio': [0, 0.22],
        'ui.prio.label': [0, 0.15],
        'ui.note.elvesq': [0.15, 0.35],
        'anim.santa.r': [0.1, 0.5],
        'anim.sleigh.ready': [0.45, 0.58],
        'anim.sig9': [0.55, 0.8],
        'anim.deer.sub': [0.8, 0.83],
        'anim.hitch': [0.7, 1],
      },
    },
    {
      id: 'ozet',
      label: 'Öncelik kuralı (özet)',
      notes:
        'Özetle: Noel Baba her uyandığında önce dokuz geyiğin hazır olup olmadığına bakar; ' +
        'değilse üç elfe yardım eder. İkisi aynı anda hazırsa önce geyikler, sonra elfler. ' +
        'Şimdi bu hikâyeyi bilgisayar dünyasına taşıyalım.',
      duration: 0.8,
      kind: 'text',
      to: { ui: { 'note.elvesq': 0, summary: 1 } },
      timing: { 'ui.note.elvesq': [0, 0.3], 'ui.summary': [0.1, 1] },
    },
  ],
}

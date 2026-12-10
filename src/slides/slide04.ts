import type { Slide } from '../engine/types'
import { SANTA_NODE } from '../scene/elfRoutes'

/**
 * SLAYT 4 — DOKUZ REN GEYİĞİ
 * Slayt 3'ün son karesinden devam eder.
 *
 * Görsel eşleşmeler (teknik bölümde açıklanacak):
 *   geyik ağıla varır             → reindeer += 1  (ve reindeerSem.wait() ile bekler)
 *   9. geyik / barınaktan sinyal  → santaSem.signal()
 *   Noel Baba uyanır               → santaSem.wait()'ten çıkış
 *   Noel Baba kızağı hazırlar      → prepareSleigh()
 *   dokuz ayrı altın kıvılcım      → reindeerSem.signal(9)
 *   sayaç 9 → 0                    → reindeer -= 9
 *   geyikler kızağa koşulur        → getHitched()
 *
 * Kurallara uygunluk: geyikler kızak hazırlanmadan (dokuz sinyal gelmeden) koşulmaz.
 *
 * Çıkış (Slayt 5 için): Noel Baba kızakta, 9 geyik koşulu, geyik sayacı 0/9,
 * atölyede e4 kapının önünde (elves = 1).
 */

const BARN_CAM = { pos: [10.75, 3.4, 11.95] as [number, number, number], target: [12.65, 0.75, 6.15] as [number, number, number] }

export const slide04: Slide = {
  id: 'dokuz-geyik',
  title: 'Dokuz Ren Geyiği',
  narrator: 1,
  budget: 70,
  initial: { continue: true },
  steps: [
    {
      id: 'tatil',
      label: 'Geyikler tatilde: barınak boş (0/9)',
      notes:
        'Şimdi ren geyiklerine bakalım. Geyikler tatilde; barınak boş, sayaç 0/9. ' +
        'Tatilden tek tek dönecekler ve her dönen geyik barınakta bekleyecek.',
      duration: 1.5,
      kind: 'camera',
      to: {
        camPos: BARN_CAM.pos,
        camTarget: BARN_CAM.target,
        deer: 0,
        ui: { 'counter.elves': 0, 'note.groups': 0, 'counter.deer': 1, 'note.vac': 1 },
      },
      camVia: [{ pos: [4.5, 4.6, 12.5], target: [6.5, 1.4, 3.0] }],
      timing: {
        deer: [0, 0.02],
        'ui.counter.elves': [0, 0.15],
        'ui.note.groups': [0, 0.15],
        'ui.counter.deer': [0.6, 0.85],
        'ui.note.vac': [0.7, 1],
      },
    },
    {
      id: 'geyik1',
      label: 'İlk geyik dönüyor (1/9)',
      notes: 'İlk geyik döndü ve barınakta bekliyor: 1/9. Noel Baba uyumaya devam ediyor.',
      duration: 1.4,
      kind: 'event',
      to: { deer: 1, ui: { 'note.vac': 0 } },
      timing: { 'ui.note.vac': [0, 0.15] },
    },
    {
      id: 'geyik5',
      label: 'Geyikler dönmeye devam ediyor (5/9)',
      notes: 'Diğerleri de birer birer geliyor: 2, 3, 4, 5… Her biri barınakta bekliyor.',
      duration: 2.0,
      kind: 'event',
      to: { deer: 5 },
    },
    {
      id: 'geyik8',
      label: 'Sekiz geyik: henüz değil (8/9)',
      notes:
        'Sekiz geyik geldi ama Noel Baba hâlâ uyuyor. Kızak için dokuzunun da gelmesi gerekiyor; ' +
        'eksik bir geyikle yola çıkılmaz.',
      duration: 1.6,
      kind: 'event',
      to: { deer: 8, ui: { 'note.notyet': 1 } },
      timing: { deer: [0, 0.78], 'ui.note.notyet': [0.8, 1] },
    },
    {
      id: 'geyik9',
      label: 'Dokuzuncu geyik: 9/9!',
      notes: 'Ve dokuzuncu geyik! 9/9 tamamlandı; bütün geyikler sevinçle zıplıyor.',
      duration: 1.8,
      kind: 'event',
      to: { deer: 9, ui: { 'note.notyet': 0 }, anim: { 'fx.deer': 1, 'deer.cheer': 1 } },
      timing: { 'ui.note.notyet': [0, 0.1], deer: [0, 0.55], 'anim.fx.deer': [0.55, 0.9], 'anim.deer.cheer': [0.55, 1] },
    },
    {
      id: 'sinyal',
      label: 'Sinyal: Noel Baba uyanıyor',
      notes:
        'Dokuzuncu geyik Noel Baba\'ya haber gönderiyor: altın sinyal barınaktan atölyeye gidiyor ' +
        've Noel Baba uyanıyor. Yalnızca dokuzuncu geyik bu sinyali gönderir.',
      duration: 2.0,
      kind: 'event',
      to: {
        camPos: [3.6, 2.4, 3.6],
        camTarget: [2.6, 1.75, -0.9],
        anim: { 'signal.deer': 1, 'santa.wake': 1 },
      },
      camVia: [{ pos: [7.5, 4.8, 9.0], target: [6.0, 2.0, 2.0] }],
      timing: { camPos: [0.05, 0.6], camTarget: [0.05, 0.6], 'anim.signal.deer': [0, 0.55], 'anim.santa.wake': [0.45, 0.95] },
    },
    {
      id: 'kizak',
      label: 'Noel Baba kızağı hazırlıyor',
      notes:
        'Noel Baba kalkıyor, kızağa gidiyor ve kızağı hazırlıyor: fenerler yanıyor, hediye çuvalı yerleşiyor. ' +
        'Geyikler bu sırada hâlâ barınakta bekliyor.',
      duration: 2.6,
      kind: 'event',
      to: {
        camPos: [6.4, 3.3, 9.6],
        camTarget: [2.2, 1.0, 3.2],
        anim: { 'santa.r': SANTA_NODE.sleigh, 'sleigh.ready': 1 },
      },
      timing: { camPos: [0, 0.35], camTarget: [0, 0.35], 'anim.santa.r': [0.05, 0.78], 'anim.sleigh.ready': [0.74, 1] },
    },
    {
      id: 'dokuz-sinyal',
      label: 'Dokuz geyiğe dokuz sinyal (sayaç 0/9)',
      notes:
        'Kızak hazır. Noel Baba şimdi her geyiğe AYRI ayrı "gelebilirsin" der: dokuz sinyal. ' +
        'Sayaç da 0\'a iner; bir sonraki Noel için yeniden sayılacak.',
      duration: 2.0,
      kind: 'event',
      to: {
        camPos: [8.3, 7.6, 15.2],
        camTarget: [8.6, 0.7, 4.9],
        ui: { 'note.nine': 1 },
        anim: { sig9: 1, 'deer.sub': 9 },
      },
      timing: { camPos: [0, 0.35], camTarget: [0, 0.35], 'anim.sig9': [0.3, 0.92], 'ui.note.nine': [0.3, 0.55], 'anim.deer.sub': [0.9, 0.95] },
    },
    {
      id: 'kosum',
      label: 'Geyikler kızağa koşuluyor',
      notes:
        'Sinyalini alan her geyik kızağa koşuluyor. Önemli kural: dokuz geyik tamamlanmadan ' +
        'kızak hazırlanmaz ve hiçbir geyik kızak hazırlanmadan koşulmaz.',
      duration: 2.2,
      kind: 'event',
      to: {
        camPos: [6.6, 6.0, 11.6],
        camTarget: [6.9, 0.6, 4.3],
        ui: { 'note.nine': 0, 'note.sleigh': 1 },
        anim: { hitch: 1 },
      },
      timing: { camPos: [0, 0.45], camTarget: [0, 0.45], 'ui.note.nine': [0, 0.1], 'anim.hitch': [0.05, 0.9], 'ui.note.sleigh': [0.82, 1] },
    },
  ],
}

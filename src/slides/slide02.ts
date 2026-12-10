import type { Slide } from '../engine/types'

/**
 * SLAYT 2 — NOEL BABA'NIN İKİ SORUMLULUĞU
 * Slayt 1'in son karesinden kesintisiz devam eder (aynı dünya, aynı ışık).
 *
 * Çıkış (Slayt 3 için geçiş noktası): kamera Noel Baba'nın odasında geniş
 * açıda, rüya baloncukları + iki koşul görünür, 9 geyik ağılda, ön duvar açık.
 * Slayt 3 `initial: { continue: true, patch: {...} }` ile buradan başlayacak.
 */
export const slide02: Slide = {
  id: 'gorevler',
  title: "Noel Baba'nın İki Sorumluluğu",
  narrator: 1,
  budget: 60,
  initial: { continue: true },
  steps: [
    {
      id: 'elfler',
      label: 'Elfler: oyuncak üretimi',
      notes:
        'Noel Baba\'nın ilk sorumluluğu elfler. Elfler bütün yıl oyuncak üretiyor: biri tren, biri ayıcık, ' +
        'biri hediye paketi. Bağımsız çalışıyorlar ama bir sorunla karşılaşınca Noel Baba\'dan yardım isteyecekler.',
      duration: 1.2,
      kind: 'slide',
      to: {
        camPos: [-2.3, 1.95, 2.95],
        camTarget: [-2.4, 0.82, -0.85],
        title: 0,
        subtitle: 0,
        ui: { 'cap.elves': 1 },
      },
      camVia: [{ pos: [-1.4, 2.7, 6.4], target: [-1.6, 1.2, -0.6] }],
      timing: { title: [0, 0.25], subtitle: [0, 0.25], 'ui.cap.elves': [0.72, 1] },
    },
    {
      id: 'geyikler',
      label: 'Ren geyikleri: Noel gecesine hazırlık',
      notes:
        'İkinci sorumluluk ren geyikleri. Dokuz geyik Noel gecesi kızağı çekecek. ' +
        'Şimdilik sadece tanışıyoruz; ne zaman ve nasıl geldiklerini birazdan göreceğiz.',
      duration: 1.5,
      kind: 'camera',
      to: {
        camPos: [10.75, 3.4, 11.95],
        camTarget: [12.65, 0.75, 6.15],
        frontWall: 1,
        deer: 9,
        ui: { 'cap.elves': 0, 'cap.deer': 1 },
      },
      camVia: [
        { pos: [-1.2, 3.2, 8], target: [-0.6, 1.4, 0] },
        { pos: [4.5, 5.2, 15], target: [9, 1.2, 5] },
      ],
      timing: { frontWall: [0.34, 0.58], deer: [0, 0.02], 'ui.cap.elves': [0, 0.12], 'ui.cap.deer': [0.8, 1] },
    },
    {
      id: 'noelbaba',
      label: 'Noel Baba dinleniyor',
      notes:
        'Ve Noel Baba… İki grupla da ilgilenmek zorunda ama her zaman çalışamaz; dinlenmesi gerekiyor. ' +
        'Bu yüzden onu boş yere uyandırmak istemiyoruz: yalnızca gerçekten ihtiyaç olduğunda.',
      duration: 1.5,
      kind: 'camera',
      to: {
        camPos: [3.75, 2.25, 3.0],
        camTarget: [2.6, 1.55, -0.95],
        frontWall: 0,
        ui: { 'cap.deer': 0, 'cap.santa': 1 },
      },
      camVia: [
        { pos: [8.5, 4.6, 12.5], target: [5.5, 1.5, 2.5] },
        { pos: [4.4, 2.8, 6.6], target: [3.0, 1.5, -0.5] },
      ],
      timing: { frontWall: [0.45, 0.78], 'ui.cap.deer': [0, 0.12], 'ui.cap.santa': [0.8, 1] },
    },
    {
      id: 'soru',
      label: 'Noel Baba ne zaman uyanmalı?',
      notes:
        'Peki Noel Baba ne zaman uyandırılmalı? Rüyasında iki grubu görüyor: solda elfler, sağda dokuz ren geyiği. ' +
        'Dinleyicilere soralım: her elf geldiğinde mi? Her geyik geldiğinde mi?',
      duration: 1.6,
      kind: 'event',
      to: {
        camPos: [2.7, 1.95, 5.7],
        camTarget: [2.66, 1.78, -0.9],
        ui: { 'cap.santa': 0, 'wake.elves': 1, 'wake.deer': 1, 'wake.question': 1 },
      },
      timing: {
        'ui.cap.santa': [0, 0.15],
        'ui.wake.elves': [0.3, 0.85],
        'ui.wake.deer': [0.42, 0.97],
        'ui.wake.question': [0.6, 0.9],
      },
    },
    {
      id: 'kosullar',
      label: 'İki uyanma koşulu',
      notes:
        'Cevap: yalnızca iki durumda. Üç elf bir araya geldiğinde YA DA dokuz ren geyiğinin hepsi döndüğünde. ' +
        'Tek bir elf ya da birkaç geyik Noel Baba\'yı uyandıramaz. Şimdi önce elflere bakalım.',
      duration: 0.9,
      kind: 'text',
      to: { ui: { 'cond.elves': 1, 'cond.or': 1, 'cond.deer': 1 } },
      timing: { 'ui.cond.elves': [0, 0.55], 'ui.cond.or': [0.3, 0.7], 'ui.cond.deer': [0.45, 1] },
    },
  ],
}

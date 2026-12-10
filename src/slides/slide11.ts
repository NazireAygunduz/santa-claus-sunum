import type { Slide } from '../engine/types'

/**
 * SLAYT 11 — CANLI SİMÜLASYON  · 2. anlatıcı
 * Tek adım: kararma altında kod düzeni kapanır, simülasyon paneli açılır.
 * Bu slaytta sahne durumunu src/sim (gerçek semaphore durum makinesi) yazar;
 * izleyici Elf ekle / Geyik getir / Sonraki adım / Oynat / Sıfırla ile yönetir.
 * Slayta her girişte simülasyon sıfırdan başlar.
 */
const RESET_T: [number, number] = [0.3, 0.32]
const RESET_UI: Record<string, number> = {
  code: 0,
  codeSplit: 0.65,
  sim: 1,
  semDock: 0,
  'semshow.santa': 0,
  'semshow.reindeer': 0,
  'semshow.elfTex': 0,
  'semshow.mutex': 0,
  actor: 0,
  'res.13': 0,
  'res.3': 0,
}

export const slide11: Slide = {
  id: 'simulasyon',
  title: 'Canlı Simülasyon',
  narrator: 2,
  budget: 110,
  initial: { continue: true },
  steps: [
    {
      id: 'sim',
      label: 'Canlı simülasyon',
      notes:
        'Şimdi sistemi siz yönetin. E: elf ekle, G: geyik getir, N: tek adım, Space: oynat/duraklat, R: sıfırla. ' +
        'Önerilen akış: (1) E ile üç elf ekleyin, Space ile oynatın: kapıda tek tek geçerler, üçüncüsü zili çalar, Noel Baba yardım eder. ' +
        '(2) Dördüncü bir elf ekleyin: grup doluyken ipte (elfTex) bekler. ' +
        '(3) Öncelik için Sıfırla, önce üç elf ekleyin, birkaç saniye sonra G ile dokuz geyik getirin: iki grup birlikte hazır olunca ' +
        '"ÖNCELİK: REN GEYİKLERİ" bandı çıkar ve Noel Baba önce kızağı hazırlar. Hızlandırmak için sunum çubuğundan 2× seçin. ' +
        'Kamera düğmeleriyle Atölye / Barınak / Kızak arasında geçebilirsiniz.',
      duration: 1.8,
      kind: 'slide',
      to: { ui: { 'fade2.in': 4, 'fade2.out': 4, 'fade2.text': 3, simPanel: 1, labels: 1, status: 1, ...RESET_UI } },
      timing: {
        'ui.fade2.text': [0, 0.02],
        'ui.fade2.in': [0, 0.28],
        'ui.fade2.out': [0.55, 0.85],
        ...Object.fromEntries(Object.keys(RESET_UI).map((k) => [`ui.${k}`, RESET_T])),
        'ui.simPanel': [0.6, 0.9],
      },
    },
  ],
}

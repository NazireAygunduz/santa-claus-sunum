import type { Slide } from '../engine/types'

/**
 * SLAYT 1 — NOEL BABA'NIN ATÖLYESİ
 * Adım 0 giriş animasyonudur; her adım bittikten sonra sahne bekler.
 */
export const slide01: Slide = {
  id: 'atolye',
  title: "Noel Baba'nın Atölyesi",
  narrator: 1,
  budget: 50,
  initial: {
    camPos: [10, 30, 58],
    camTarget: [0, 3, -8],
    fov: 38,
    frontWall: 1,
    title: 0,
    subtitle: 0,
    sway: 1,
    deer: 0,
    ui: {},
    anim: {},
  },
  steps: [
    {
      id: 'giris',
      label: "Kuzey Kutbu'na iniş",
      notes:
        "Kuzey Kutbu'ndayız. Karlı, küçük bir köy… Ortadaki sıcak ışıklı yapı Noel Baba'nın atölyesi. " +
        'Bu gece burada iki grup çalışıyor ve hepsi aynı kişiye ihtiyaç duyuyor.',
      duration: 4.5,
      kind: 'intro',
      to: { camPos: [0.4, 7.6, 21.5], camTarget: [0, 2.4, -0.5] },
      camVia: [{ pos: [-9, 17, 38], target: [-1, 2.5, -3] }],
    },
    {
      id: 'elfler',
      label: 'Atölyenin içi: elfler',
      notes:
        'İçeride elfler oyuncak yapıyor. Her elf kendi işini bağımsız yürütüyor. ' +
        'İleride her elf ayrı bir thread olacak.',
      duration: 1.5,
      kind: 'camera',
      to: { camPos: [-2.2, 2.35, 4.7], camTarget: [-2.7, 1.15, -1.1], frontWall: 0 },
      camVia: [{ pos: [-0.8, 4.4, 11], target: [-1.6, 1.6, -0.6] }],
      timing: { frontWall: [0.05, 0.5] },
    },
    {
      id: 'noelbaba',
      label: 'Şömine başında uyuyan Noel Baba',
      notes:
        'Noel Baba şöminenin yanında uyuyor. Dinlenmesi gerekiyor; ' +
        'bu yüzden yalnızca belirli koşullar gerçekleştiğinde uyandırılacak.',
      duration: 1.3,
      kind: 'camera',
      to: { camPos: [3.75, 2.25, 3.0], camTarget: [2.6, 1.55, -0.95] },
      camVia: [{ pos: [0.6, 2.6, 4.4], target: [0.6, 1.25, -1.0] }],
    },
    {
      id: 'baslik',
      label: 'Başlık: Santa Claus Problem',
      notes:
        'Bu hikâye, işletim sistemlerindeki klasik bir senkronizasyon problemine dayanıyor: ' +
        "Santa Claus Problem (Downey, Little Book of Semaphores, 5.5). Şimdi kuralları tanıyalım.",
      duration: 1.4,
      kind: 'camera',
      to: { camPos: [0.3, 3.4, 10.8], camTarget: [0.3, 1.55, -0.9], title: 1, subtitle: 1 },
      timing: { title: [0.45, 0.85], subtitle: [0.62, 1] },
    },
  ],
}

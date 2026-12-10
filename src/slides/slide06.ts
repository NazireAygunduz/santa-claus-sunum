import type { Slide } from '../engine/types'

/**
 * SLAYT 6 — HİKÂYEDEN THREAD'LERE (2. anlatıcı)
 * Slayt 5'in son karesinden devam eder. Sahne sıfırlanmaz: o an zaten
 * algoritmanın gerçek bir anıdır —
 *   Noel Baba kızağı hazırladı ve reindeerSem.signal(9) yaptı, reindeer -= 9 → 0
 *   geyikler getHitched()
 *   3 elf grubu tamamlandı (elves = 3), 3. elf elfTex'i tutuyor (elfTex = 0)
 *   elflerin santaSem sinyali henüz işlenmedi (santaSem = 1)
 *   kimse sayaçlara dokunmuyor (mutex = 1)
 *
 * Çıkış (Slayt 7 için): kuş bakışı, etiketler + semaphore rozetleri + eşleme kartı açık.
 */
export const slide06: Slide = {
  id: 'threadler',
  title: "Hikâyeden Thread'lere",
  narrator: 2,
  budget: 45,
  initial: { continue: true },
  steps: [
    {
      id: 'bolum2',
      label: 'Bölüm 2: Hikâyeden bilgisayara',
      notes:
        'Şimdi hikâyeyi bir bilgisayarın gözünden okuyalım. Az önce gördüğümüz an, ' +
        'Santa Claus Problem algoritmasının tam ortasından bir kare.',
      duration: 1.6,
      kind: 'slide',
      to: {
        camPos: [3.4, 4.5, 12.6],
        camTarget: [3.7, 1.15, 0.9],
        ui: { summary: 0, section: 1 },
        anim: { 'sem.santa': 1, 'sem.reindeer': 0, 'sem.elfTex': 0, 'sem.mutex': 1 },
      },
      camVia: [{ pos: [3.0, 6.5, 12.5], target: [4.0, 1.0, 1.5] }],
      timing: {
        'ui.summary': [0, 0.2],
        'ui.section': [0.55, 0.85],
        'anim.sem.santa': [0, 0.01],
        'anim.sem.reindeer': [0, 0.01],
        'anim.sem.elfTex': [0, 0.01],
        'anim.sem.mutex': [0, 0.01],
      },
    },
    {
      id: 'etiketler',
      label: "Her karakter bir thread",
      notes:
        'Her karakter bağımsız çalışan bir thread: bir Santa thread, elf thread\'leri ve dokuz reindeer thread. ' +
        'Aynı anda çalışırlar ve ortak verileri paylaşırlar; sorun da tam burada başlar.',
      duration: 1.6,
      kind: 'event',
      to: { ui: { section: 0, labels: 1 } },
      timing: { 'ui.section': [0, 0.2], 'ui.labels': [0.1, 1] },
    },
    {
      id: 'model',
      label: 'Durumlar, semaphore\'lar, sinyal yolları',
      notes:
        'Atölye bir senkronizasyon modeline dönüşüyor. Yeşil nokta: çalışan thread, mavi nokta: bekleyen thread. ' +
        'Zil santaSem, kırmızı ip elfTex, kızaktaki dokuz sinyal reindeerSem; sayaçları da mutex koruyor. ' +
        'Değerlere bakın: santaSem = 1, çünkü elflerin sinyali henüz işlenmedi; Noel Baba geyikleri bitirince onu alacak.',
      duration: 1.6,
      kind: 'event',
      to: { ui: { tech: 1, sems: 1 }, anim: { paths: 1 } },
      timing: { 'ui.tech': [0, 0.5], 'ui.sems': [0.2, 0.9], 'anim.paths': [0.3, 0.9] },
    },
    {
      id: 'esleme',
      label: 'Hikâye → bilgisayar eşlemesi',
      notes:
        'Özet eşleme: Noel Baba, elfler ve geyikler thread; zil santaSem; kızağın dokuz sinyali reindeerSem; ' +
        'kırmızı ip elfTex; sayaç kilidi mutex. Şimdi bu semaphore\'ları tek tek koda bakarak inceleyelim.',
      duration: 0.8,
      kind: 'text',
      to: { ui: { mapping: 1 } },
    },
  ],
}

/**
 * Sunumdaki kod blokları (Downey, The Little Book of Semaphores, 5.5).
 * Kodun kendisi kitaptaki çözümle birebir aynıdır; yalnızca açıklamalar eklenmiştir.
 */

export type Tok = { t: string; c: string }

const KW = new Set(['while', 'True', 'False', 'if', 'elif', 'else', 'def', 'return'])

/** Basit Python vurgulayıcı */
export function highlight(line: string): Tok[] {
  const out: Tok[] = []
  const re = /(\s+)|(#.*$)|([A-Za-z_][A-Za-z0-9_]*)|(\d+)|(==|>=|<=|\+=|-=|=|[().,:])|(.)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    const [s, ws, com, id, num, op] = m
    if (ws) out.push({ t: s, c: '' })
    else if (com) out.push({ t: s, c: 'tk-com' })
    else if (id) {
      const next = line.slice(re.lastIndex).trimStart()[0]
      if (KW.has(id)) out.push({ t: s, c: 'tk-kw' })
      else if (id === 'Semaphore') out.push({ t: s, c: 'tk-cls' })
      else if (next === '(') out.push({ t: s, c: 'tk-fn' })
      else out.push({ t: s, c: 'tk-id' })
    } else if (num) out.push({ t: s, c: 'tk-num' })
    else if (op) out.push({ t: s, c: 'tk-op' })
    else out.push({ t: s, c: '' })
  }
  return out
}

export interface CodeBlock {
  id: string
  file: string
  lines: string[]
  /** satır indeksi → kısa açıklama (ekranda gösterilir) */
  explain: Record<number, string>
  /** sıkı yerleşim (uzun bloklar için) */
  compact?: boolean
  /** çok sıkı yerleşim (16+ satır) */
  dense?: boolean
  /** koşul satırları: satır → ifadenin o anki değerlerle yazımı */
  conds?: Record<number, (v: { elves: number; reindeer: number }) => string>
  /** değişkenler panelinde gösterilecek değişkenler: [ad, kaynak, ilk satır] */
  watch: { name: string; src: 'elves' | 'reindeer' | 'sem.santa' | 'sem.reindeer' | 'sem.elfTex' | 'sem.mutex'; line: number }[]
}

export const CODE_BLOCKS: CodeBlock[] = [
  {
    id: 'init',
    file: 'baslangic.py',
    lines: [
      'elves = 0',
      'reindeer = 0',
      '',
      'santaSem = Semaphore(0)',
      'reindeerSem = Semaphore(0)',
      '',
      'elfTex = Semaphore(1)',
      'mutex = Semaphore(1)',
    ],
    explain: {
      0: "`elves`: Noel Baba'nın kapısında bekleyen elf sayısı. Başta kimse yok.",
      1: "`reindeer`: tatilden dönüp barınakta bekleyen geyik sayısı. Başta 0.",
      3: "`santaSem`, Noel Baba'yı uyandırmak için kullanılan semaphore'dur. 0 → Noel Baba uyur, bir signal() gelene kadar bekler.",
      4: "`reindeerSem`: geyikler burada bekler. 0 → kimse geçemez; Noel Baba kızağı hazırlayınca 9 kez signal() yapacak.",
      6: "`elfTex`: elf grubunun kapısı (kırmızı ip). 1 → ilk elf hemen geçebilir; üçüncü elf onu tutar.",
      7: "`mutex`, ortak sayaçlara aynı anda birden fazla thread'in erişmesini engeller. 1 → kilit şu an serbest.",
      8: "Başlangıç hazır: sayaçlar 0. `santaSem` ve `reindeerSem` 0 → bekletir. `elfTex` ve `mutex` 1 → ilk geleni geçirir.",
    },
    watch: [
      { name: 'elves', src: 'elves', line: 0 },
      { name: 'reindeer', src: 'reindeer', line: 1 },
      { name: 'santaSem', src: 'sem.santa', line: 3 },
      { name: 'reindeerSem', src: 'sem.reindeer', line: 4 },
      { name: 'elfTex', src: 'sem.elfTex', line: 6 },
      { name: 'mutex', src: 'sem.mutex', line: 7 },
    ],
  },
  {
    id: 'santa',
    file: 'santa.py',
    compact: true,
    lines: [
      'while True:',
      '    santaSem.wait()',
      '',
      '    mutex.wait()',
      '',
      '    if reindeer >= 9:',
      '        prepareSleigh()',
      '        reindeerSem.signal(9)',
      '        reindeer -= 9',
      '',
      '    elif elves == 3:',
      '        helpElves()',
      '',
      '    mutex.signal()',
    ],
    explain: {
      0: "Santa thread sonsuz bir döngüde çalışır: uyur, uyanır, işini yapar, tekrar uyur.",
      1: "`santaSem.wait()`: değer 0 ise Noel Baba burada bloklanır (uyur). Biri signal() yapınca geçer.",
      3: "`mutex.wait()`: sayaçlara bakmadan önce kilidi alır. Bu sırada kimse sayaçları değiştiremez.",
      5: "Önce geyiklere bakar: `reindeer >= 9` mu? Öncelik buradan gelir: geyikler elflerden önce kontrol edilir.",
      6: "`prepareSleigh()`: Noel Baba kızağı hazırlar.",
      7: "`reindeerSem.signal(9)`: bekleyen 9 geyiğin her birine birer izin. Hepsi `getHitched()`'e geçer.",
      8: "`reindeer -= 9`: sayaç sıfırlanır (kilit hâlâ Noel Baba'da).",
      10: "Geyikler hazır değilse elflere bakar: `elves == 3` mü?",
      11: "`helpElves()`: Noel Baba üç elfe yardım eder.",
      13: "`mutex.signal()`: kilidi bırakır; döngü başa döner ve Noel Baba yeniden uyur.",
    },
    conds: {
      5: (v) => `${v.reindeer} ≥ 9`,
      10: (v) => `${v.elves} == 3`,
    },
    watch: [
      { name: 'santaSem', src: 'sem.santa', line: 0 },
      { name: 'mutex', src: 'sem.mutex', line: 0 },
      { name: 'elves', src: 'elves', line: 0 },
      { name: 'reindeer', src: 'reindeer', line: 0 },
      { name: 'reindeerSem', src: 'sem.reindeer', line: 0 },
      { name: 'elfTex', src: 'sem.elfTex', line: 0 },
    ],
  },
  {
    id: 'reindeer',
    file: 'reindeer.py',
    compact: true,
    lines: [
      'mutex.wait()',
      '',
      'reindeer += 1',
      '',
      'if reindeer == 9:',
      '    santaSem.signal()',
      '',
      'mutex.signal()',
      '',
      'reindeerSem.wait()',
      '',
      'getHitched()',
    ],
    explain: {
      0: "`mutex.wait()`: sayaca dokunmadan önce kilidi al. Başka bir geyik o an sayacı değiştiriyorsa burada bekler.",
      2: "`reindeer += 1`: \"ben geldim\". Kilit bizde olduğu için bu artış güvenli.",
      4: "Dokuzuncu muyum? `reindeer == 9` ise Noel Baba'yı uyandırma sırası bende.",
      5: "`santaSem.signal()`: zili çal. Yalnızca dokuzuncu geyik bu satıra gelir.",
      7: "`mutex.signal()`: kilidi bırak; sıradaki geyik sayaca dokunabilir.",
      9: "`reindeerSem.wait()`: kızak hazırlanana kadar bekle. Değer 0 olduğu için burada bloklanır.",
      11: "`getHitched()`: Noel Baba'nın signal(9)'undan bir izin alan geyik kızağa koşulur.",
    },
    conds: { 4: (v) => `${v.reindeer} == 9` },
    watch: [
      { name: 'reindeer', src: 'reindeer', line: 0 },
      { name: 'mutex', src: 'sem.mutex', line: 0 },
      { name: 'santaSem', src: 'sem.santa', line: 0 },
      { name: 'reindeerSem', src: 'sem.reindeer', line: 0 },
    ],
  },
  {
    id: 'elf',
    file: 'elf.py',
    compact: true,
    dense: true,
    lines: [
      'elfTex.wait()',
      'mutex.wait()',
      'elves += 1',
      'if elves == 3:',
      '    santaSem.signal()',
      'else:',
      '    elfTex.signal()',
      'mutex.signal()',
      '',
      'getHelp()',
      '',
      'mutex.wait()',
      'elves -= 1',
      'if elves == 0:',
      '    elfTex.signal()',
      'mutex.signal()',
    ],
    explain: {
      0: "`elfTex.wait()`: grup kapısından (kırmızı ip) geç. Değer 0 ise bekle: önceki grup henüz bitmemiş ya da biri sayacı değiştiriyor.",
      1: "`mutex.wait()`: sayaca dokunmadan önce kilidi al.",
      2: "`elves += 1`: kuyruğa katıldım.",
      3: "Üçüncü muyum? `elves == 3` ise grup tamamlandı.",
      4: "`santaSem.signal()`: zili çal. Üçüncü elf `elfTex`'i bırakmaz; böylece dördüncü elf içeri giremez.",
      5: "Grup henüz tamam değil…",
      6: "`elfTex.signal()`: kapıyı bir sonraki elfe aç.",
      7: "`mutex.signal()`: kilidi bırak.",
      9: "`getHelp()`: yardım al. Kitabın çözümünde bu satır Noel Baba'nın uyanmasını beklemez; `helpElves()` ile aynı anda çalışır.",
      11: "Ayrılırken yine önce kilit: `mutex.wait()`.",
      12: "`elves -= 1`: gruptan ayrıldım.",
      13: "Son ayrılan ben miyim? `elves == 0` mı?",
      14: "`elfTex.signal()`: son elf grup kapısını açar; bekleyen elfler yeni bir grup kurabilir.",
      15: "`mutex.signal()`: kilidi bırak.",
    },
    conds: {
      3: (v) => `${v.elves} == 3`,
      13: (v) => `${v.elves} == 0`,
    },
    watch: [
      { name: 'elves', src: 'elves', line: 0 },
      { name: 'elfTex', src: 'sem.elfTex', line: 0 },
      { name: 'mutex', src: 'sem.mutex', line: 0 },
      { name: 'santaSem', src: 'sem.santa', line: 0 },
    ],
  },
]

/**
 * Santa Claus Problem — gerçek semaphore simülasyonu (Downey, Little Book of Semaphores 5.5).
 * Saf TypeScript; görselden bağımsız. Her `step()` tek bir thread'in tek bir satırını çalıştırır.
 *
 * Semaphore: değer ≥ 0 tutulur; wait() değer 0 ise thread'i kuyruğa alır (bloklar),
 * signal() kuyrukta thread varsa birini uyandırır (o thread wait'i tamamlamış sayılır),
 * yoksa değeri 1 artırır. (Downey'nin negatif değerli gösterimiyle davranış olarak eşdeğer.)
 *
 * Zamanlayıcı: çalışmaya hazır thread'ler arasında öncelik Noel Baba > geyik > elf;
 * aynı öncelikte sırayla (round-robin). `getHelp()`'e ek bir bekleme koşulu EKLENMEMİŞTİR;
 * Noel Baba'nın yardımı önceliği sayesinde elfler ayrılmadan önce gerçekleşir.
 */

export type SemName = 'santaSem' | 'reindeerSem' | 'elfTex' | 'mutex'
export type Kind = 'santa' | 'elf' | 'deer'

export interface Thread {
  id: string // 'santa' | 'e1'..'e4' | 'd0'..'d8'
  kind: Kind
  /** çalışıyor mu (elf/geyik için: eklendi mi) */
  active: boolean
  pc: number
  blockedOn: SemName | null
  /** elf: gruptaki sıra (0–2) — kuyruk yeri için */
  slot: number
  /** son koşulun sonucu (dallanma) */
  branch: boolean
  /** geyik: koşuldu mu (kızakta) */
  hitched: boolean
  /** round-robin için son çalıştığı adım */
  lastRun: number
  /** elf: getHelp() ilerlemesi (kendi sırası geldikçe artar) */
  work: number
  /** elf: Noel Baba bu gruba helpElves() yaptı mı */
  helped: boolean
}

/**
 * getHelp() kaç sıra sürer — bekleme koşulu DEĞİL, işin süresi.
 * Noel Baba'nın yardımını almış elf işini çabuk bitirir; yardım almamış elf uzun uğraşır
 * ama yine de beklemeden bitirebilir (kitaptaki çözümün davranışı).
 */
export const GETHELP_TURNS = { helped: 3, alone: 120 }

export interface SimEvent {
  /** olayın sıra numarası (artan; günlük kısaltılsa da tekrarlanmaz) */
  seq: number
  n: number
  who: string
  text: string
  /** görsel efekt anahtarı */
  fx?: 'bell' | 'deerSignal' | 'sig9' | 'elvesFull' | 'deerFull' | 'priority' | 'helpElves' | 'prepare' | 'lock' | 'unlock' | 'night'
}

/** Programlar: her satırın görünen kod metni (kitaptaki satırlar) */
export const PROGRAMS: Record<Kind, string[]> = {
  santa: [
    'santaSem.wait()', // 0
    'mutex.wait()', // 1
    'if reindeer >= 9:', // 2
    'prepareSleigh()', // 3
    'reindeerSem.signal(9)', // 4
    'reindeer -= 9', // 5
    'elif elves == 3:', // 6
    'helpElves()', // 7
    'mutex.signal()', // 8
  ],
  elf: [
    '(oyuncak bozuldu)', // 0
    'elfTex.wait()', // 1
    'mutex.wait()', // 2
    'elves += 1', // 3
    'if elves == 3:', // 4
    'santaSem.signal()', // 5  (doğru dalı)
    'elfTex.signal()', // 6  (else dalı)
    'mutex.signal()', // 7
    'getHelp()', // 8
    'mutex.wait()', // 9
    'elves -= 1', // 10
    'if elves == 0:', // 11
    'elfTex.signal()', // 12
    'mutex.signal()', // 13
  ],
  deer: [
    '(tatilden dönüyor)', // 0
    'mutex.wait()', // 1
    'reindeer += 1', // 2
    'if reindeer == 9:', // 3
    'santaSem.signal()', // 4
    'mutex.signal()', // 5
    'reindeerSem.wait()', // 6
    'getHitched()', // 7
  ],
}

const PRIORITY: Record<Kind, number> = { santa: 3, deer: 2, elf: 1 }

export class SantaSim {
  sems: Record<SemName, { value: number; queue: string[] }> = {
    santaSem: { value: 0, queue: [] },
    reindeerSem: { value: 0, queue: [] },
    elfTex: { value: 1, queue: [] },
    mutex: { value: 1, queue: [] },
  }
  elves = 0
  reindeer = 0
  threads: Thread[] = []
  events: SimEvent[] = []
  tick = 0
  /** son çalışan thread (vurgulama için) */
  lastId: string | null = null
  /** kızak hazır mı (görsel) */
  sleighReady = false
  /** her olayda artar (görsel tetikleyiciler için) */
  version = 0
  /** efekt sayaçları (test ve özet için; günlük sınırından bağımsız) */
  fxCount: Record<string, number> = {}
  /** efekt sırası (son 200) */
  fxOrder: string[] = []
  /** toplam olay sayısı */
  eventSeq = 0

  constructor() {
    this.threads.push(this.mk('santa', 'santa', true))
    for (let i = 1; i <= 4; i++) this.threads.push(this.mk(`e${i}`, 'elf', false))
    for (let i = 0; i < 9; i++) this.threads.push(this.mk(`d${i}`, 'deer', false))
  }
  private mk(id: string, kind: Kind, active: boolean): Thread {
    return { id, kind, active, pc: 0, blockedOn: null, slot: -1, branch: false, hitched: false, lastRun: -1, work: 0, helped: false }
  }
  get(id: string) {
    return this.threads.find((t) => t.id === id)!
  }
  line(t: Thread) {
    return PROGRAMS[t.kind][t.pc] ?? ''
  }
  private log(who: string, text: string, fx?: SimEvent['fx']) {
    this.events.push({ seq: ++this.eventSeq, n: this.tick, who, text, fx })
    if (fx) {
      this.fxCount[fx] = (this.fxCount[fx] ?? 0) + 1
      this.fxOrder.push(`${who}:${fx}`)
      if (this.fxOrder.length > 200) this.fxOrder.shift()
    }
    if (this.events.length > 60) this.events.shift()
    this.version++
  }
  private name(t: Thread) {
    return t.kind === 'santa' ? 'Noel Baba' : t.kind === 'elf' ? `E${t.id.slice(1)}` : `R${Number(t.id.slice(1)) + 1}`
  }

  // ---------- kullanıcı eylemleri ----------
  /** Tezgâhtaki bir elfi sorunla kapıya gönderir. false: boşta elf yok. */
  addElf() {
    const t = this.threads.find((x) => x.kind === 'elf' && !x.active)
    if (!t) return false
    t.active = true
    t.pc = 0
    t.slot = -1
    t.work = 0
    t.helped = false
    this.log(this.name(t), 'oyuncağı bozuldu, yardım istiyor')
    return true
  }
  /** Tatildeki bir geyiği geri getirir. Hepsi koşulmuşsa önce Noel gecesini bitirir. */
  addDeer() {
    const deer = this.threads.filter((x) => x.kind === 'deer')
    if (deer.every((d) => d.hitched)) this.endNight()
    const t = deer.find((x) => !x.active && !x.hitched)
    if (!t) return false
    t.active = true
    t.pc = 0
    this.log(this.name(t), 'tatilden dönüyor')
    return true
  }
  /** Kızak yola çıktı: geyikler yeniden tatile, kızak boşalır (algoritma dışı, sahne olayı). */
  private endNight() {
    for (const d of this.threads.filter((x) => x.kind === 'deer')) {
      d.active = false
      d.hitched = false
      d.pc = 0
    }
    this.sleighReady = false
    this.log('Kızak', 'yola çıktı; geyikler yeniden tatilde', 'night')
  }

  // ---------- zamanlayıcı ----------
  /** Çalışmaya hazır thread'ler (bloklu değil, aktif). `busy`: görsel olarak henüz hareket eden thread'ler. */
  runnable(busy: (id: string) => boolean = () => false) {
    return this.threads.filter((t) => t.active && !t.blockedOn && !busy(t.id))
  }
  /** Sıradaki thread'i seçer (öncelik + round-robin) */
  pick(busy?: (id: string) => boolean) {
    const r = this.runnable(busy)
    if (!r.length) return null
    r.sort((a, b) => PRIORITY[b.kind] - PRIORITY[a.kind] || a.lastRun - b.lastRun)
    return r[0]
  }
  /** Tek adım: seçilen thread'in tek satırını çalıştırır. Çalıştırılan thread'i döndürür. */
  step(busy?: (id: string) => boolean) {
    const t = this.pick(busy)
    if (!t) return null
    this.tick++
    t.lastRun = this.tick
    this.lastId = t.id
    if (t.kind === 'santa') this.runSanta(t)
    else if (t.kind === 'elf') this.runElf(t)
    else this.runDeer(t)
    this.version++
    return t
  }

  // ---------- semaphore işlemleri ----------
  private wait(t: Thread, s: SemName): boolean {
    const sem = this.sems[s]
    if (sem.value > 0) {
      sem.value--
      return true
    }
    sem.queue.push(t.id)
    t.blockedOn = s
    this.log(this.name(t), `${s}.wait() → bekliyor ⏸`)
    return false
  }
  private signal(s: SemName, n = 1) {
    const sem = this.sems[s]
    for (let k = 0; k < n; k++) {
      const id = sem.queue.shift()
      if (id) {
        const w = this.get(id)
        w.blockedOn = null
        w.pc++ // bekleyen thread wait'i tamamlamış olur
        this.log(this.name(w), `${s} ile uyandı ▶`)
      } else sem.value++
    }
  }

  // ---------- programlar ----------
  private runSanta(t: Thread) {
    const N = this.name(t)
    switch (t.pc) {
      case 0:
        if (this.wait(t, 'santaSem')) {
          this.log(N, 'santaSem.wait() geçti → uyandı')
          t.pc = 1
        }
        return
      case 1:
        if (this.wait(t, 'mutex')) {
          this.log(N, 'mutex.wait() → kilidi aldı', 'lock')
          t.pc = 2
        }
        return
      case 2: {
        const ok = this.reindeer >= 9
        t.branch = ok
        if (ok && this.elves === 3) this.log(N, `if reindeer >= 9 → doğru (elves == 3 de bekliyor: ÖNCELİK geyiklerde)`, 'priority')
        else this.log(N, `if reindeer >= 9 → ${ok ? 'doğru' : 'yanlış'} (${this.reindeer} ≥ 9)`)
        t.pc = ok ? 3 : 6
        return
      }
      case 3:
        this.sleighReady = true
        this.log(N, 'prepareSleigh() → kızak hazır', 'prepare')
        t.pc = 4
        return
      case 4:
        this.signal('reindeerSem', 9)
        this.log(N, 'reindeerSem.signal(9) → 9 izin', 'sig9')
        t.pc = 5
        return
      case 5:
        this.reindeer -= 9
        this.log(N, `reindeer -= 9 → ${this.reindeer}`)
        t.pc = 8
        return
      case 6: {
        const ok = this.elves === 3
        this.log(N, `elif elves == 3 → ${ok ? 'doğru' : 'yanlış'} (${this.elves} == 3)`)
        t.pc = ok ? 7 : 8
        return
      }
      case 7:
        for (const e of this.threads) if (e.kind === 'elf' && e.active && e.slot >= 0) e.helped = true
        this.log(N, 'helpElves() → elflere yardım ediyor', 'helpElves')
        t.pc = 8
        return
      case 8:
        this.signal('mutex')
        this.log(N, 'mutex.signal() → kilidi bıraktı; döngü başa', 'unlock')
        t.pc = 0
        return
    }
  }

  private runElf(t: Thread) {
    const N = this.name(t)
    switch (t.pc) {
      case 0:
        t.pc = 1
        return
      case 1:
        if (this.wait(t, 'elfTex')) {
          this.log(N, 'elfTex.wait() → grup kapısından geçti')
          t.pc = 2
        }
        return
      case 2:
        if (this.wait(t, 'mutex')) {
          this.log(N, 'mutex.wait() → kilidi aldı', 'lock')
          t.pc = 3
        }
        return
      case 3:
        this.elves++
        t.slot = this.elves - 1
        this.log(N, `elves += 1 → ${this.elves}`, this.elves === 3 ? 'elvesFull' : undefined)
        t.pc = 4
        return
      case 4:
        t.branch = this.elves === 3
        this.log(N, `if elves == 3 → ${t.branch ? 'doğru' : 'yanlış'} (${this.elves} == 3)`)
        t.pc = t.branch ? 5 : 6
        return
      case 5:
        this.signal('santaSem')
        this.log(N, 'santaSem.signal() → zil çaldı 🔔', 'bell')
        t.pc = 7
        return
      case 6:
        this.signal('elfTex')
        this.log(N, 'else: elfTex.signal() → kapıyı açtı')
        t.pc = 7
        return
      case 7:
        this.signal('mutex')
        this.log(N, 'mutex.signal() → kilidi bıraktı', 'unlock')
        t.pc = 8
        return
      case 8:
        if (t.work === 0) this.log(N, 'getHelp() → yardım alıyor…')
        t.work++
        if (t.work >= (t.helped ? GETHELP_TURNS.helped : GETHELP_TURNS.alone)) {
          this.log(N, t.helped ? 'getHelp() bitti' : 'getHelp() bitti (Noel Baba henüz yardım etmeden!)')
          t.pc = 9
        }
        return
      case 9:
        if (this.wait(t, 'mutex')) {
          this.log(N, 'mutex.wait() → kilidi aldı', 'lock')
          t.pc = 10
        }
        return
      case 10:
        this.elves--
        this.log(N, `elves -= 1 → ${this.elves}`)
        t.pc = 11
        return
      case 11:
        t.branch = this.elves === 0
        this.log(N, `if elves == 0 → ${t.branch ? 'doğru' : 'yanlış'} (${this.elves} == 0)`)
        t.pc = t.branch ? 12 : 13
        return
      case 12:
        this.signal('elfTex')
        this.log(N, 'elfTex.signal() → son elf, grup kapısını açtı')
        t.pc = 13
        return
      case 13:
        this.signal('mutex')
        this.log(N, 'mutex.signal() → işine döndü', 'unlock')
        t.active = false
        t.pc = 0
        t.slot = -1
        return
    }
  }

  private runDeer(t: Thread) {
    const N = this.name(t)
    switch (t.pc) {
      case 0:
        t.pc = 1
        return
      case 1:
        if (this.wait(t, 'mutex')) {
          this.log(N, 'mutex.wait() → kilidi aldı', 'lock')
          t.pc = 2
        }
        return
      case 2:
        this.reindeer++
        this.log(N, `reindeer += 1 → ${this.reindeer}`, this.reindeer === 9 ? 'deerFull' : undefined)
        t.pc = 3
        return
      case 3:
        t.branch = this.reindeer === 9
        this.log(N, `if reindeer == 9 → ${t.branch ? 'doğru' : 'yanlış'}`)
        t.pc = t.branch ? 4 : 5
        return
      case 4:
        this.signal('santaSem')
        this.log(N, 'santaSem.signal() → Noel Baba\'ya haber', 'deerSignal')
        t.pc = 5
        return
      case 5:
        this.signal('mutex')
        this.log(N, 'mutex.signal() → kilidi bıraktı', 'unlock')
        t.pc = 6
        return
      case 6:
        if (this.wait(t, 'reindeerSem')) t.pc = 7
        return
      case 7:
        t.hitched = true
        t.active = false
        this.log(N, 'getHitched() → kızağa koşuldu')
        return
    }
  }
}

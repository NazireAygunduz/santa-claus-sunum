/**
 * Presentation Engine — temel tipler.
 *
 * Model:  Presentation → Slide → Step → SceneState snapshot
 *
 * Her slaytın bir `initial` durumu vardır. Her adım (Step) bu duruma bir
 * değişiklik (`to`) uygular. snapshot[i] = i adet adım tamamlandıktan sonraki
 * durumdur ve önceden, deterministik olarak hesaplanır. Ekranda görülen her şey
 * (kamera, başlık, karakter pozları, ileride sayaçlar/semaphore'lar) bu
 * durumdan türetilir. Geri gitmek = önceki snapshot'a atlamak; animasyonu
 * tersine oynatmak yok.
 */

import type { StepKind } from './config'

export type Vec3 = [number, number, number]

/** Slayt sahnesinin "önemli olay" durumu. Ortam animasyonları buraya girmez. */
export interface SceneState {
  camPos: Vec3
  camTarget: Vec3
  fov: number
  /** Atölyenin ön duvarı (1 = görünür, 0 = kaldırılmış "dollhouse" görünümü) */
  frontWall: number
  /** Başlık kartı opaklığı */
  title: number
  /** Alt başlık opaklığı */
  subtitle: number
  /** Kamera hafif ortam salınımı (0 = kapalı) */
  sway: number
  /** Barınaktaki ren geyikleri: 0–9 (kesirli değer = i. geyiğin giriş ilerlemesi) */
  deer: number
  /**
   * Ekran katmanı öğelerinin görünürlüğü (0–1), kimliğe göre.
   * Örn. { 'cap.elves': 1, 'wake.question': 1 }. Adımlar yalnızca değişen
   * anahtarları yazar; diğerleri önceki snapshot'tan devralınır.
   */
  ui: Record<string, number>
  /**
   * Hikâye kanalları (0–… sayılar): elf rota konumları, kapı, zil, sinyal,
   * Noel Baba'nın uyanıklığı vb. Sahne bileşenleri bunları okur.
   */
  anim: Record<string, number>
}

export type TimingKey = keyof SceneState | `ui.${string}` | `anim.${string}`

export interface Step {
  id: string
  /** Sunum çubuğunda / presenter view'de görünen kısa ad */
  label: string
  /** Konuşmacı notu (yalnızca presenter view'de görünür) */
  notes: string
  /** 1× hızda animasyon süresi (saniye). Gerçek süre: engine/config.ts */
  duration: number
  /** Animasyon türü — hız ayarı bu türe göre uygulanır (engine/config.ts) */
  kind: StepKind
  /** Bu adım tamamlandığında duruma uygulanacak değişiklik */
  to: Partial<SceneState>
  /** Kameranın geçeceği ara noktalar (Catmull-Rom) */
  camVia?: { pos: Vec3; target: Vec3 }[]
  /**
   * Alan bazlı zamanlama: [başlangıç, bitiş] (0–1, adımın süresine oranla).
   * Örn. { title: [0.4, 1] } → başlık adımın %40'ında belirmeye başlar.
   */
  timing?: Partial<Record<TimingKey, [number, number]>>
}

/** Slaytın başlangıcı: kendi durumu ya da önceki slaydın son durumunun devamı. */
export type SlideStart = SceneState | { continue: true; patch?: Partial<SceneState> }

export interface Slide {
  id: string
  title: string
  /** Hangi anlatıcı: 1 = hikâye, 2 = teknik */
  narrator: 1 | 2
  /** Prova için konuşma süresi bütçesi (saniye) — presenter view'de gösterilir */
  budget?: number
  /**
   * `{ continue: true }` → bu slayt önceki slaydın son karesinden başlar
   * (sahne ışınlanmaz; slaytlar arası geçiş kesintisizdir).
   */
  initial: SlideStart
  /** steps[0] slaydın giriş animasyonudur */
  steps: Step[]
}

/** Motorun dışarıya yayınladığı kesikli durum (UI ve presenter view için). */
export interface EngineStatus {
  slideIndex: number
  slideCount: number
  stepIndex: number
  stepCount: number
  settled: boolean
  paused: boolean
  slideTitle: string
  stepLabel: string
  notes: string
  nextLabel: string | null
  narrator: 1 | 2
  /** Kullanıcı hız çarpanı (1, 1.5, 2) */
  speed: number
  /** bu slaydın konuşma bütçesi (sn) ve sunumun tüm slaytlarının bütçeleri */
  budget: number
  budgets: number[]
}

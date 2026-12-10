/**
 * SUNUM ZAMANLAMA AYARLARI — bütün geçiş/olay animasyon hızları buradan yönetilir.
 *
 * Her adımın `duration` değeri "1× hızdaki temel süre"dir (saniye) ve bir
 * `kind` (tür) taşır. Ekranda oynayan gerçek süre:
 *
 *     duration / (PRESENTATION_CONFIG.kindSpeed[kind] × PRESENTATION_CONFIG.animationSpeed × kullanıcı hızı)
 *
 * Kullanıcı hızı sunum çubuğundaki 1× / 1.5× / 2× seçicisidir (tarayıcıda hatırlanır).
 * Ortam animasyonları (kar, şömine, nefes, göz kırpma) bu ayarlardan ETKİLENMEZ.
 */
export type StepKind =
  | 'intro' // özel sinematik giriş (Kuzey Kutbu'na iniş)
  | 'camera' // kamera geçişi (+ eşlik eden yazılar)
  | 'text' // yalnızca yazı/başlık
  | 'zoom' // yakınlaştırma / büyüteç
  | 'event' // önemli olay (elf gelişi, zil, uyanma…)
  | 'slide' // slaytlar arası geçiş

export const PRESENTATION_CONFIG = {
  /** Bütün geçiş/olay animasyonları için genel çarpan (1 = tasarlanan hız). */
  animationSpeed: 1,
  /** Türe göre ek çarpan. Örn. kamera geçişlerini ayrıca hızlandırmak için camera: 1.2 */
  kindSpeed: {
    intro: 1,
    camera: 1,
    text: 1,
    zoom: 1,
    event: 1,
    slide: 1,
  } as Record<StepKind, number>,
  /** Sunum çubuğundaki hız seçenekleri */
  userSpeeds: [1, 1.5, 2] as const,
  /** Hedef süre aralıkları (1× için, saniye) — yeni adımlar yazılırken rehber. */
  targets: {
    camera: [0.8, 1.5],
    character: [0.5, 1.2],
    text: [0.3, 0.6],
    zoom: [0.4, 0.8],
    slide: [0.6, 1.2],
    event: [1, 2],
  },
}

const KEY = 'santa-sunum-speed'
let userSpeed = Number(localStorage.getItem(KEY)) || 1

export function getUserSpeed() {
  return userSpeed
}
export function setUserSpeed(v: number) {
  userSpeed = v
  localStorage.setItem(KEY, String(v))
}

/** Bir adımın ekrandaki gerçek süresi (saniye). */
export function effectiveDuration(base: number, kind: StepKind) {
  return base / (PRESENTATION_CONFIG.kindSpeed[kind] * PRESENTATION_CONFIG.animationSpeed * userSpeed)
}

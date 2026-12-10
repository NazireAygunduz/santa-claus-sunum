# Santa Claus Problem — Animasyonlu 3D Sunum
## Güncellenmiş PHASE 1 planı (v2)

### 1. Ürün tanımı
Bir video ya da oyun değil, **PowerPoint mantığıyla kontrol edilen 3D sunum**. Çalışma mantığı:

- Her slaytın bir başlangıç durumu ve sırayla ilerleyen **adımları** var. Adım 0, slaydın giriş animasyonudur.
- Bir adım bittiğinde sahne **bekler**. Konuşmacı ilerletmeden önemli bir olay gerçekleşmez.
- Kar, şömine, ışıklar, nefes alma ve göz kırpma gibi **ortam animasyonları** sürekli döner ve adım durumunu etkilemez.

### 2. Görsel tarz: Soft 3D / Cozy Stylized Christmas
- Mat ve kadifemsi materyaller kullanılıyor (`MeshPhysicalMaterial` + sheen). Kil hissi yalnızca çok hafif bir el yapımı normal map ile veriliyor (şiddet 0.05–0.2).
- Parmak izi, yüzey kıpırtısı (boiling) ve 12 FPS yok. Animasyonlar **60 FPS hedefli ve akıcı**.
- Işık: soğuk ay ışığı ve gece mavisi gökyüzü dışarıda, amber şömine ve lamba ışığı içeride. Gölgeler yumuşak (PCF soft + AO).
- Post-process: Bloom (yalnızca ışık kaynakları), hafif tilt-shift (minyatür hissi), vignette ve ACES tonemapping.
- Palet: `#A83F44` kırmızı · `#345746` yeşil · `#FFF4E5` krem · `#EFC17B` bal altını · `#966447` zencefil · `#DDECF2` kar mavisi · `#F4BD74` amber.
- **Semantik renkler** (ileriki slaytlarda sabit kalacak): altın = sinyal, kırmızı kilit = mutex, buz mavisi = bekleyen thread, yeşil nabız = çalışan thread.

### 2b. Zamanlama (tek yerden)
- Bütün geçiş/olay süreleri `src/engine/config.ts` → `PRESENTATION_CONFIG` ile yönetilir (genel çarpan + tür bazlı çarpan: intro, camera, text, zoom, event, slide).
- Her adım `duration` (1× temel süre) ve `kind` taşır. Sunum çubuğunda ve presenter view'de 1× / 1.5× / 2× seçici var; ortam animasyonları etkilenmez.
- Hedefler (1×): kamera 0,8–1,5 sn · karakter 0,5–1,2 · yazı 0,3–0,6 · büyüteç 0,4–0,8 · slayt geçişi 0,6–1,2 · önemli olay 1–2 sn.

### 3. Mimari

```
Presentation Engine (src/engine/presentation.ts)
 ├─ Slides            (src/slides/*.ts)       — veri: adımlar, kamera, notlar
 ├─ Animation Steps   { to, camVia, timing, duration, notes }
 ├─ State Snapshots   snapshot[i] = initial + adım1..i  (önceden, deterministik)
 ├─ 3D Scene Controller (src/scene/*)          — yalnızca live.state'i okur
 └─ Semaphore Simulation (PHASE 6 — src/sim/)  — saf TS, snapshot'a girer
```

- **Tek doğruluk kaynağı** `(slideIndex, stepIndex, time)` üçlüsüdür. Ekrandaki durum bu üçlüden saf fonksiyonla hesaplanır.
- **Geri alma** animasyonu tersine oynatmaz; önceki snapshot'a atlar. Simülasyon eklendiğinde sayaçlar, semaphore değerleri, kuyruklar ve karakter pozları aynı snapshot'ın parçası olacak. Her adımın sim durumu, başlangıçtan itibaren deterministik replay ile hesaplanıp önbelleğe alınır.
- **Sağ ok:** adım oynuyorsa onu tamamlar (PowerPoint davranışı), bittiyse sonraki adıma geçer.
- **Sol ok:** önceki adımın bekleme durumuna döner.
- **Space:** aktif animasyonu duraklatır veya devam ettirir. Ortam animasyonları dönmeye devam eder.
- **R:** slaytı başa alır. **F:** tam ekran. **P:** presenter view.
- **Slaytlar arası süreklilik:** `initial: { continue: true }` ile bir slayt, önceki slaydın son karesinden başlar. Slayt 2 böyle başlıyor; Slayt 3 de Slayt 2'nin son karesinden (Noel Baba'nın odası, rüya baloncukları, ağılda 9 geyik) devam edecek.
- **Prova kısayolu:** `?at=2.3` adresi, sunumu Slayt 2 / Adım 3'ün bekleme durumunda açar.
- **Presenter view** (`?view=presenter`): ayrı pencerede açılır ve BroadcastChannel ile senkron çalışır. Notlar, sıradaki adım, süre sayacı ve kontroller içerir. Projektöre gitmez.

### 4. Slayt planı (15 dk, iki anlatıcı)

| # | Slayt | Anlatıcı | Adımlar |
|---|---|---|---|
| 1 | Noel Baba'nın Atölyesi ✅ | 1 | iniş → elfler → Noel Baba → başlık |
| 2 | Noel Baba'nın İki Sorumluluğu ✅ | 1 | elfler → ren geyikleri → Noel Baba dinleniyor → "ne zaman uyanmalı?" → iki koşul |
| 3 | Üç Küçük Elf ✅ | 1 | elf1 (1/3) → elf2 (2/3) → elf3 (3/3 + zil, ip kapanır) → sinyal + Noel Baba uyanır → 4. elf ipte bekler → grup biter, ip açılır, 4. elf 1/3 |
| 4 | Dokuz Ren Geyiği ✅ | 1 | boş barınak 0/9 → 1/9 → 5/9 → 8/9 (henüz değil) → 9/9 sevinç → sinyal, Noel Baba uyanır → kızağa yürür, kızağı hazırlar → 9 ayrı sinyal, sayaç 0/9 → koşum |
| 5 | Büyük Çatışma ✅ | 1 | kararma: bir sonraki Noel → bölünmüş ekran (solda elfler 3/3, ortada Noel Baba, sağda geyikler 9/9) → iki sinyal → "önce kimle?" → ÖNCELİK: GEYİKLER → önce geyikler, elflerin isteği sırada → öncelik kuralı özeti |
| 6 | Hikâyeden Thread'lere ✅ | 2 | Bölüm 2 kartı → thread etiketleri (Santa, E1–E4, R1–R9) → durumlar + semaphore rozetleri (santaSem=1, elfTex=0, reindeerSem=0, mutex=1) + sinyal yolları → hikâye→bilgisayar eşleme kartı |
| 7 | Semaphore'lar (büyüteç) ✅ | 2 | KOD kararması → başlangıç durumu; solda editör, sağda 3D → `elves=0` → `reindeer=0` → `santaSem=Semaphore(0)` (zil) → `reindeerSem=Semaphore(0)` (ağıl) → `elfTex=Semaphore(1)` (ip) → `mutex=Semaphore(1)` (sayaç tahtası + kilit) → başlangıç hazır |
| 8 | Santa Algoritması ✅ | 2 | 18 adım, iki senaryo: elf grubu (wait → sinyal → uyanır → mutex.wait → if ✗ → elif ✓ → helpElves → mutex.signal → döngü) ve dokuz geyik (sinyal → uyanır → mutex.wait → if ✓ → prepareSleigh → signal(9) → reindeer -= 9 → mutex.signal) |
| 9 | Reindeer Algoritması ✅ | 2 | KOD kararması → R1 satır satır (mutex.wait → reindeer += 1 → if ✗ → mutex.signal → reindeerSem.wait ⏸) → R2–R8 → R9 (… if ✓ → santaSem.signal → mutex.signal) → dokuzu bekler, Noel Baba signal(9) → getHitched() |
| 10 | Elf Algoritması ✅ | 2 | KOD kararması → E1 satır satır (elfTex.wait → mutex.wait → elves += 1 → if ✗ → else elfTex.signal → mutex.signal → getHelp) → E2 → E3 (… if ✓ → santaSem.signal, ip kapalı kalır) → E4 elfTex.wait ⏸ → getHelp + helpElves → ayrılış (elves -= 1; son elf if ✓ → elfTex.signal → E4 geçer) |
| 11 | Canlı Simülasyon ✅ | 2 | gerçek semaphore durum makinesi (src/sim): Elf ekle (E) · Geyik getir (G) · Sonraki adım (N) · Oynat/Duraklat (Space) · Sıfırla (R) · kamera seçimi; thread listesi, değişkenler, olay günlüğü, öncelik bandı |
| 12 | Sonuç ✅ | 2 | FİNAL kararması → Noel gecesi (Noel Baba kızakta, geyikler koşulu) → "Ne öğrendik?" kartı (4 semaphore + öncelik + getHelp notu) → Teşekkürler · Sorular · kaynak |

### 5. Algoritma sadakati (Downey 5.5)
- `reindeerSem.signal(9)` dokuz ayrı signal olarak modellenir.
- Öncelik **yalnızca** Santa'nın `if reindeer >= 9 … elif elves == 3` karar anında uygulanır.
- `getHelp()` için ek bir bekleme koşulu yoktur. Hikâye modunda scheduler, Santa'yı önce çalıştırır. Bu bir zamanlama tercihidir ve sunumda öyle söylenecek.

### 6. PowerPoint'e aktarma (opsiyonel, sonra)
- Motor deterministik olduğu için her adım `?capture=slayt:adım` modunda **sabit dt** ile (gerçek zamandan bağımsız) kare kare render edilebilir.
- Her adım ayrı bir kısa klip (WebM → ffmpeg ile MP4) ve bekleme durumu PNG olarak dışa aktarılır.
- PowerPoint'te her adım bir slayt olur: video otomatik oynar, sonunda son kare ile bekler.
- Etkileşimli simülasyon (slayt 11) PowerPoint'te korunamaz; bunun yerine kayıtlı bir senaryo videosu kullanılır.

### 7. Performans notları
- Statik dekor `StaticBatch` ile materyale göre birleştiriliyor (yüzlerce draw call → birkaç düzine).
- Tüm shader'lar yüklemede önceden derleniyor; o sırada "Kuzey Kutbu hazırlanıyor…" perdesi görünüyor ve giriş animasyonu bitene kadar bekliyor.
- Uyarlanabilir kalite: FPS düşük kalırsa önce AO kapanıyor, sonra çözünürlük 1x'e iniyor.
- Elle kalite bayrakları: `?fx=0`, `?ao=0`, `?tilt=0`, `?shadows=0`.
- **Sunumdan önce mutlaka sunum yapılacak bilgisayarda Chrome/Edge ile tam ekran deneyin.**

### 8. Karakter varlıkları
- Şu anki karakterler, kodda yumuşak dönel formlardan oluşturulmuş prosedürel modeller.
- Daha yüksek kalite istenirse Blender (veya yerel image-to-3D + Blender temizliği) ile hazırlanmış GLB modeller aynı bileşen arayüzünün arkasına takılabilir: `<Santa/>`, `<Elf look activity/>`.

## Faz 7 — Son cila (tamamlandı)
- **Presenter view süre bütçesi:** slayt başına bütçe (toplam 14:40, 1. anlatıcı ≈5:20, 2. anlatıcı ≈9:20), bu slayttaki süre, toplam süre, "plana göre önde/geride" ve renkli çubuk (yeşil < %80, sarı ≤ %100, kırmızı aşım). "Süreyi sıfırla" düğmesi.
- **PowerPoint dışa aktarma:** sunum ekranında `Shift+X`. Tarayıcının ekran yakalamasıyla (bu sekme) her adım için PNG ya da WebM; HTML katmanları dahil. Dosyalar seçilen klasöre (Chrome/Edge) + `konusmaci-notlari.txt`. Tam ekranda (F) çalıştırın; `Shift+X` ile durdurulur.
- **Yükleme:** görünür pencerede dev modunda ≈5 sn; gizli/arka plan sekmede tarayıcı kısıtladığı için uzar. Sunumdan önce bir kez açmak shader önbelleğini ısıtır.
- **Tam prova testi:** 103 adım ileri + geri, konsol hatası yok; `dist` yeniden derlendi.

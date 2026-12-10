# 🎅 Santa Claus Problem — Etkileşimli 3D Sunum

İşletim Sistemleri dersi için hazırlanmış, tarayıcıda çalışan **etkileşimli 3D animasyonlu bir sunum**.
Klasik bir senkronizasyon problemi olan **Santa Claus Problem**'i (Allen B. Downey, *The Little Book of Semaphores*, §5.5)
sıcak, yumuşak "claymation" tarzında bir Noel atölyesinde anlatır: önce hikâye, sonra thread'ler, semaphore'lar,
kitaptaki kodun satır satır açıklaması ve en sonda canlı bir simülasyon.

> Yaklaşık 15 dakikalık, iki anlatıcılı bir sunum için tasarlandı. İnternet bağlantısı veya ücretli bir servis gerektirmez; tamamen yerel çalışır.

---

## ✨ Özellikler

- **PowerPoint gibi kontrol:** Her slayt adımlardan oluşur. `→` sonraki adım, `←` önceki adım. Geri dönüş ters oynatma değil, adımın kayıtlı hâline anında dönüştür.
- **Yaşayan sahne:** Kar yağar, şömine yanar, karakterler nefes alır ve göz kırpar. Sunum beklerken de sahne canlı kalır.
- **Kod ↔ animasyon eşleşmesi:** Kitaptaki kodun her satırı ayrı bir adımdır. Büyüteç satıra yaklaşır, 3D dünyada o satırın karşılığı oynar.
- **Kitaba sadık algoritma:** Ren geyiği önceliği Noel Baba'nın kararında uygulanır, `reindeerSem.signal(9)` dokuz ayrı sinyal olarak gösterilir. `getHelp()` için kitapta olmayan hiçbir bekleme koşulu eklenmemiştir.
- **Canlı simülasyon (Slayt 11):** Elf ekleyin, geyik getirin, adım adım ya da otomatik çalıştırın. Thread durumları ve semaphore değerleri anlık olarak görünür.
- **Konuşmacı ekranı:** Ayrı pencerede konuşmacı notları, sıradaki adım ve slayt başına **süre bütçesi** (plana göre önde/geride uyarısı).
- **Slayt menüsü:** Herhangi bir slayta ya da adıma doğrudan atlama.
- **Hız ayarı:** Geçiş animasyonları 1× / 1.5× / 2× (sahnenin ortam animasyonları etkilenmez).
- **PowerPoint için dışa aktarma:** Her adım PNG ya da WebM video olarak kaydedilebilir, konuşmacı notları da metin dosyasına yazılır.

## 🎬 Sunumun akışı

| # | Slayt | Anlatıcı |
|---|-------|----------|
| 1 | Noel Baba'nın Atölyesi | 1 |
| 2 | Noel Baba'nın İki Sorumluluğu | 1 |
| 3 | Üç Küçük Elf | 1 |
| 4 | Dokuz Ren Geyiği | 1 |
| 5 | Büyük Çatışma (öncelik: geyikler) | 1 |
| 6 | Hikâyeden Thread'lere | 2 |
| 7 | Semaphore'lar (büyüteç) | 2 |
| 8 | Santa Algoritması | 2 |
| 9 | Reindeer Algoritması | 2 |
| 10 | Elf Algoritması | 2 |
| 11 | Canlı Simülasyon | 2 |
| 12 | Sonuç | 2 |

## 🚀 Çalıştırma

Gerekli: [Node.js](https://nodejs.org/) 20.19 veya üstü (LTS sürümü yeterli).

**Windows'ta en kolay yol:** `SUNUMU-BASLAT.bat` dosyasına çift tıklayın. İlk seferde paketleri kurar ve sunumu derler, sonra tarayıcıda `http://localhost:4173` adresini açar. Sunum boyunca açılan siyah pencereyi kapatmayın.

Terminalden:

```bash
npm install
npm run dev        # geliştirme modu
npm run build      # derleme (dist/)
npm run preview    # derlenmiş sürümü çalıştırma
```

Kodda değişiklik yaptıktan sonra `SUNUMU-GUNCELLE.bat` (ya da `npm run build`) ile sunumu yeniden derleyin.

## ⌨️ Kısayollar

| Tuş | İşlev |
|-----|-------|
| `→` / `PageDown` | Sonraki adım (oynayan animasyonu önce tamamlar) |
| `←` / `PageUp` | Önceki adım |
| `Space` | Duraklat / devam |
| `R` | Slaytı başa al |
| `F` | Tam ekran |
| `S` | Slayt menüsü |
| `P` | Konuşmacı ekranı (ayrı pencere) |
| `Shift + X` | PowerPoint için dışa aktarma |

**Canlı simülasyonda:** `E` elf ekle · `G` geyik getir · `N` sonraki adım · `Space` oynat/duraklat · `R` sıfırla

**Prova için:** adresin sonuna `?at=8.3` eklerseniz sunum doğrudan 8. slaytın 3. adımından açılır.
Yavaş bilgisayarlarda `?ao=0`, `?shadows=0` veya `?fx=0` görsel efektleri azaltır.

## 🛠️ Teknolojiler

React 19 · TypeScript · Vite · Three.js · React Three Fiber · drei · postprocessing.
Yazı tipleri (Fredoka, Nunito, JetBrains Mono) projeyle birlikte gelir; çevrimdışı çalışır.

## 📁 Proje yapısı

```
src/
  engine/   Sunum motoru: adımlar, anlık durumlar, zamanlama, hız ayarı, konuşmacı ekranı eşitlemesi
  slides/   Her slaytın adımları ve konuşmacı notları (slide01.ts … slide12.ts)
  scene/    3D dünya: atölye, köy, karakterler (Noel Baba, elfler, geyikler), ışık ve efektler
  sim/      Canlı simülasyon: thread ve semaphore modeli + sahneye bağlayan katman
  ui/       Arayüz: kod editörü, yazılar, kontrol çubuğu, slayt menüsü, konuşmacı ekranı, dışa aktarma
```

Ayrıntılı tasarım ve geliştirme notları: [PLAN.md](PLAN.md)

## 📚 Kaynak

Allen B. Downey, *The Little Book of Semaphores*, Bölüm 5.5 — "The Santa Claus problem".
Kitap ücretsizdir: <https://greenteapress.com/wp/semaphores/>

## 👥 Hazırlayanlar

- [Nazire Aygündüz](https://github.com/NazireAygunduz)
- [Hasan Şeker](https://github.com/lhasanseker)

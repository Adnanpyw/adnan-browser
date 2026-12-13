# Adnan Browser

Chromium gömülü masaüstü tarayıcı. Sekmeler, adres çubuğu, yer imleri, şifre kasası,
reklam engelleyici, indirilenler, geçmiş, gizli sekme, çeviri ve sistem paneli.


## v0.5.0 — Chrome tarzı ayarlar menüsü

- **Ayarlar menüsü yenilendi:** üç büyük düğme (Yeni sekme · Yeni pencere · Gizli mod),
  altında her biri kendi bölümünü açan liste: Geçmiş, İndirilenler, Yer imleri, Sekmeler,
  Uzantılar, Sistem paneli, Çeviri, Hesap, **Görünüm ve kişiselleştirme**, Hakkında.
  En altta `Ayarlar · Yardım · Çıkış`.
- **Uygula düğmesi:** tema, çözünürlük, arka plan, performans gibi seçimler artık anında
  yazılmıyor; altta **Uygula / Geri al** var. Yeni sekme açmana gerek yok.
- **Kendi temanı yap:** Ayarlar → Tema → *Kendi temam*; vurgu, arka plan ve yazı rengini seç.
- **Görünüm seçenekleri:** yer imleri şeridi, kalkan ve çeviri düğmeleri, kompakt/yuvarlak
  sekmeler, arka plan animasyon hızı.
- **Kendi müziğin:** yeni sekmedeki Müzik kartından dosya seç (cihazda saklanır).
- **Klavye sesi** daha tok ve duyulur (iki katmanlı tık).
- **Yeni pencere** gerçekten ayrı pencere açıyor; pencere düğmeleri hangi penceredeyse onu yönetiyor.
- **Pencereyi sürükleme:** başlık çubuğunun boş alanından tutup taşıyabilirsin.

## ⬇️ İndir ve kur

### 🪟 Windows 64-bit

**[Adnan-Browser-Setup-0.6.2.exe — doğrudan indir](https://github.com/Adnanpyw/adnan-browser/releases/latest/download/Adnan-Browser-Setup-0.6.2.exe)** (~116 MB)

1. Yukarıdaki bağlantıya tıkla — dosya inmeye başlar.
2. İndirilen `Adnan-Browser-Setup-0.6.2.exe` dosyasına çift tıkla.
3. Windows "Bilgisayarınızı korudu" (SmartScreen) uyarısı verebilir — dosyada kod imzası yok:
   **Ek bilgi → Yine de çalıştır**.
4. Kurulum yerini seçmene gerek yok, **İleri → Yükle**. Masaüstüne **Adnan Browser** kısayolu gelir.

### 🤖 Android (APK)

**[Adowser-0.6.2.apk — doğrudan indir](https://github.com/Adnanpyw/adnan-browser/releases/latest/download/Adowser-0.6.2.apk)** (~2,9 MB)

1. Telefonda bağlantıya dokun — APK iner.
2. İndirilen `Adowser-0.6.2.apk` dosyasına dokun.
3. Android "Bilinmeyen kaynaklara izin ver" derse: **Ayarlar → İzin ver** (dosya yöneticisinden veya
   Chrome'dan kuruyorsan o uygulama için).
4. **Kur** → **Aç**. Uygulama menüsünde **Adowser** olarak görünür.

> Android sürümü aynı sade düzeni taşır: üstte logo + sekme şeridi, ortada adres çubuğu,
> altta geri / ileri / yenile / ana sayfa / kapat. Sekmeye uzun basınca kapanır.

> Son sürüm yoksa: [Releases sayfası](https://github.com/Adnanpyw/adnan-browser/releases)

![Yeni sekme](docs/yeni-sekme.png)

## Yeni sekme sayfası (Adowser)

- **Animasyonlu 4K arka plan**: 8 WebGL sahnesi (Kuzey Işıkları, Nebula, Akışkan Renk, Neon Izgara,
  Parçacık Ağı, Dalgalar, Kod Yağmuru, Ateş Hattı, **Mermi & Kan**). Kalite: hızlı / dengeli / **ultra (4K keskinlik)**.
  Video indirilmez, uygulama boyutu artmaz, internet gerekmez.
- **Widget'lar**: sistem paneli (işlemci, bellek, RAM, ekran kartı — gerçek ölçüm), yapılacaklar,
  not (otomatik kayıt), chill müzik, durum kartı.
- **Hızlı erişim**: ekle/sil, tarayıcının içinde açılır.
- Hepsi cihazda saklanır (localStorage).

## Ne var?

| Bölüm | Ne yapar | Nerede |
|---|---|---|
| Sekmeler | Yeni/kapat, orta tıkla kapat, sekme listesi | üst şerit |
| Gizli sekme | Ayrı oturum: çerezler normal sekmelerle karışmaz | `Ctrl+Shift+N` |
| Adres çubuğu | Adres veya arama; Google/DuckDuckGo/Bing/Yandex | üst orta |
| Yer imleri | `Ctrl+D`, şerit + tam sayfa | araç çubuğu ☆ |
| Geçmiş | Son 5000 sayfa, arama, tek tek veya toplu silme | `Ctrl+H` |
| İndirilenler | İndirme kaydı, ilerleme, dosyayı aç, klasörü aç | `Ctrl+J` |
| Şifre kasası | AES-256-GCM + PBKDF2-SHA256 (310.000 tur), ana parola diske yazılmaz | `Ctrl+Shift+P` |
| Reklam engelleyici | Alan adı listesi + yol kalıbı | 🛡 düğmesi |
| Çeviri | Seçili metin veya sayfanın tamamı, 7 dil | 文A düğmesi |
| Sistem paneli | İşlemci, RAM, disk ve ekran kartı oranları | 📊 düğmesi |
| Uzantılar | Site adı + JS betiği: o siteye girince çalışır | Ayarlar → Uzantılar |
| Hesap | Ad + e-posta, cihazda saklanır | Ayarlar → Hesap |
| Lisans | MIT + bileşen lisansları, lisans kimliği | Ayarlar → Lisans |
| Kişiselleştirme | Kırmızı-beyaz ve turuncu-siyah tema, klavye tuş sesi, arka plan chill müzik | Ayarlar |
| Performans | Dengeli / en yüksek hız / ultra grafik | Ayarlar veya 📊 paneli |

Yazı tipi Google'ın açık lisanslı **Roboto**'su — dosya uygulamayla gelir (`ui/fonts/`),
internet gerekmez.

## Kısayollar

| | |
|---|---|
| `Ctrl+T` | Yeni sekme |
| `Ctrl+Shift+N` | Gizli sekme |
| `Ctrl+W` | Sekmeyi kapat |
| `Ctrl+L` | Adres çubuğu |
| `Ctrl+D` | Yer imi ekle/çıkar |
| `Ctrl+H` | Geçmiş |
| `Ctrl+J` | İndirilenler |
| `Ctrl+Shift+P` | Şifre kasası |
| `F5` | Yenile |
| `Esc` | Açık pencereyi kapat |

## Kaynaktan çalıştırma

```bash
npm install
npm start
```

İlk çalıştırmada ~250 MB Electron indirir (`node node_modules/electron/install.js`).

## Paketleme

```bash
npm run dist        # dist/ altında NSIS kurulum .exe
```

## Testler

```bash
npm test            # 16 birim testi + jsdom arayüz duman testi (34 kontrol)
```

Arayüz testi gerçek `index.html` + `app.js`'i jsdom'da çalıştırır: her pencereyi açar,
geçmiş/indirme satırlarının çizildiğini, sistem paneli değerlerinin yazıldığını,
lisans kimliğinin basıldığını ve tema geçişini ölçer.

```bash
powershell -File tools/drag-test.ps1   # pencere gerçekten sürükleniyor mu (ölçer)
node tools/check-font.cjs               # Roboto gerçekten yüklendi mi (ölçer)
node tools/translate-test.cjs           # çeviri ucu çalışıyor mu
```

## Sınırlar (dürüstçe)

- **Google hesabıyla senkronizasyon yok.** Google üçüncü taraf tarayıcılara OAuth istemcisi
  vermiyor; Gmail'e normal web sitesi olarak girilebilir, ama yer imi/şifre senkronizasyonu
  Google'ın iznine bağlı.
- **Chrome eklentisi (.crx) yüklenmez.** İmzasız/kendi kopyası kurulumu tarayıcı motoru
  tarafından engellenir; bunun yerine yukarıdaki "Uzantılar" (site + betik) var.
- **Kod imzası yok** — SmartScreen uyarısı normaldir.
- Şifre kasasındaki **ana parola kaybolursa kasa açılmaz** (tasasım gereği geri alma yok).

## Lisans

MIT — ayrıntı ve bileşen lisansları uygulama içinde **Ayarlar → Lisans** ekranında.

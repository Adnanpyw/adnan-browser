# Adnan Browser

Chromium (Electron) gömülü masaüstü tarayıcı. Sekmeler, adres çubuğu, yer imleri,
cihaz içi şifre kasası ve reklam engelleyici.

## Kurulum

```bash
npm install
npm start
```

İlk çalıştırmada ~250 MB Electron indirir: `node node_modules/electron/install.js`

## Paketleme

```bash
npm run dist      # dist/ altında .exe (NSIS kurulum dosyası)
```

## Özellikler

- **Sekmeler** — `webview` tabanlı, `Ctrl+T` yeni, `Ctrl+W` kapat, `Ctrl+L` adres çubuğu
- **İki tema** — kırmızı (aydınlık) / turuncu (karanlık), ayarlardan
- **Reklam engelleyici** — alan adı listesi + yol kalıbı (`main.js`), kalkan düğmesinden aç/kapa
- **Şifre kasası** — AES-256-GCM + PBKDF2-SHA256 (310.000 tur), veri yalnızca bu bilgisayarda
  (`%APPDATA%/adnan-browser/vault.json`), düz metin diske hiç yazılmaz
- **Yer imleri** — `Ctrl+D`, araç çubuğunun altındaki şerit
- **Pencere** — çerçevesiz, sürüklenebilir başlık çubuğu, boyut son kapanıştan hatırlanır

## Sınır

Google hesabıyla (Gmail) yer imi/şifre senkronizasyonu **yoktur**: Google üçüncü taraf
tarayıcılara OAuth istemcisi vermiyor. Gmail'e normal web sitesi olarak girilebilir.

## Testler

```bash
npm test                                  # birim testleri (16)
powershell -File tools/drag-test.ps1      # pencere gerçekten sürükleniyor mu (ölçer)
```

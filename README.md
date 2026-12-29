# Life Timeline 4.0

Aplikasi untuk memperbaiki diri: habit tracker, ibadah, diary, fokus, kesehatan, refleksi, target, XP & lencana.
Satu data yang sama bisa dibuka di **website, HP Android (APK), dan Windows**, dan semuanya tersinkron ke **Google Sheet** milikmu.

| Folder | Isi |
|---|---|
| `web/` | Aplikasinya (website + PWA). Dipakai juga oleh APK Android. |
| `android/` | Bungkus Android: pengingat, notifikasi, kunci sidik jari / wajah / PIN HP |
| `apps-script/Api.gs` | Jembatan sinkron ke Google Sheet (ditambahkan ke proyek Apps Script lama) |
| `.github/workflows/build.yml` | Membangun APK dan memasang website secara otomatis |

---

## 1. Sambungkan Google Sheet (sekali saja)

1. Buka proyek Apps Script Life Timeline yang lama (Code, Features, Insights, dll. **tetap dipakai**).
2. Buat file skrip baru bernama `Api`, lalu tempel isi `apps-script/Api.gs`. File ini harus ada **paling bawah**.
3. Pilih fungsi **`setupApi`**, lalu klik **Run** dan izinkan aksesnya.
4. Buka **Execution log** dan salin **TOKEN** yang muncul.
5. Buka **Deploy → New deployment → Web app** dengan pengaturan:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Klik Deploy, lalu salin **URL** yang berakhiran `/exec`.
6. Di aplikasi, buka **Pengaturan → Sinkronisasi**, tempel URL dan token, lalu ketuk **Sambungkan**.
   Data lama di Sheet akan otomatis masuk.
7. Untuk perangkat lain, buka **Pengaturan → Tampilkan kode / QR**. Pindai QR-nya, atau tempel kodenya di perangkat lain.

> ⚠ Token dan kode sambung itu seperti kunci rumah. Jangan dibagikan. Kalau bocor, jalankan `resetApiToken` lalu sambungkan ulang.
> Dashboard lama tetap bisa dibuka (hanya oleh akunmu sendiri). Fitur seperti Life Story, PDF, Galeri, People, Surat, dan Countdown tetap ada di sana.

## 2. Pasang di GitHub (website + APK otomatis)

1. Buat repository **Public** baru di GitHub.
2. Unggah **seluruh isi** folder ini, termasuk folder `.github`. Jumlahnya kurang dari 100 file, jadi bisa lewat Add file → Upload files.
   Folder `.github` tidak terlihat? Buat filenya manual lewat **Add file → Create new file** dengan nama `.github/workflows/build.yml`, lalu salin isinya dari bagian paling bawah README ini.
3. Buka **Settings → Pages → Source: GitHub Actions**.
4. Buka tab **Actions** dan tunggu sampai centang hijau (±5–8 menit). Kalau belum berjalan, klik **Build & Deploy → Run workflow**.
5. Website siap di `https://NAMAKAMU.github.io/NAMAREPO/`

### Android
- Buka website di HP, lalu masuk ke **Lainnya → Pengaturan → Tentang → 📱 Unduh aplikasi Android (APK)**.
  Atau ambil APK dari tab Actions → run terakhir → Artifacts.
- Pasang APK-nya. Kalau diminta, izinkan "instal dari sumber tidak dikenal".
- Versi APK berikutnya bisa langsung dipasang menimpa yang lama tanpa kehilangan data.

### Windows
- Buka website di **Edge** atau Chrome, lalu klik ikon **Install app** di address bar (atau menu ⋯ → Apps → Install).
  Aplikasi muncul di Start Menu dan bisa dibuka tanpa internet.

### iPhone
- Buka website di Safari, lalu ketuk **Bagikan → Tambahkan ke Layar Utama**.

## 3. Keamanan: kunci aplikasi

| Perangkat | Cara membuka kunci |
|---|---|
| **Android (APK)** | Mengikuti keamanan HP: **sidik jari, pengenalan wajah, atau PIN / pola / kata sandi** layar kunci. Memakai dialog resmi Android (BiometricPrompt). |
| **Windows** | **Windows Hello** (wajah, sidik jari, atau PIN Windows), ditambah PIN aplikasi sebagai cadangan |
| **iPhone / Mac** | **Face ID / Touch ID**, ditambah PIN aplikasi sebagai cadangan |
| **Browser lain** | PIN aplikasi |

Cara mengaktifkan: buka **Pengaturan → 🔒 Kunci aplikasi**.
- **Kunci lagi setelah:** Langsung / 1 / 5 / 15 menit di latar belakang.
- **Lindungi layar** (Android): memblokir screenshot dan menyembunyikan isi aplikasi di daftar aplikasi terbaru.
- Menyalakan atau mematikan kunci selalu meminta verifikasi dulu.
- Di Android, kunci aplikasi butuh kunci layar HP. Kalau HP belum memakai kunci layar, aplikasi akan mengarahkanmu ke pengaturan keamanan HP.
- Di versi web, PIN aplikasi dikunci sementara setelah 5 kali salah.
- Catatan diary 🔒 tetap dienkripsi terpisah (AES-256) dengan PIN diary.

Catatan jujur: kunci aplikasi mencegah orang lain membuka aplikasi di perangkatmu. Di versi web, data yang tersimpan di browser tidak dienkripsi. Pakai juga kunci layar perangkatmu.

## 4. Kalau ada masalah

- **"Gagal sambung"**: cek URL (harus berakhiran `/exec`) dan token. Setiap kali kode Apps Script diubah, buat **Deploy → Manage deployments → Edit → Version: New version**.
- **Pengingat Android tidak muncul**: izinkan notifikasi. Matikan juga "hemat baterai" untuk Life Timeline (Pengaturan HP → Aplikasi → Life Timeline → Baterai → Tanpa batasan).
- **Aplikasi Android berhenti**: saat dibuka lagi akan muncul laporan error. Ketuk **Salin laporan** lalu kirimkan.

---

### Isi `.github/workflows/build.yml` (cadangan jika folder `.github` tidak ikut terunggah)

```yaml
name: Build & Deploy

on:
  push:
    branches: [main, master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - uses: gradle/actions/setup-gradle@v4
      - name: Build APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew --no-daemon assembleRelease
      - name: Rename APK
        run: cp android/app/build/outputs/apk/release/app-release.apk LifeTimeline.apk
      - uses: actions/upload-artifact@v4
        with:
          name: LifeTimeline-apk
          path: LifeTimeline.apk

  pages:
    needs: apk
    if: always()
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - name: Siapkan situs
        run: cp -r web site
      - uses: actions/download-artifact@v4
        continue-on-error: true
        with:
          name: LifeTimeline-apk
          path: site
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: site
      - id: deploy
        uses: actions/deploy-pages@v4
```

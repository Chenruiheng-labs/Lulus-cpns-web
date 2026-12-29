# DIFF-INVENTORY-V4

## R14 — Resume audit closure

- `[VERIFIED VIA TOOLS]` Preserved the interrupted r14 delta in `assets/app.css`.
- `[VERIFIED VIA TOOLS]` The delta makes a populated home failure notice static and contained, and gives the public upgrade comparison its own bounded horizontal scroller with `overscroll-behavior-x: contain`.
- `[VERIFIED VIA TOOLS]` 51-page parser, nav/current-marker assertions, CSS brace balance, 19 JavaScript syntax checks, and `git diff --check` pass.
- `[UNVERIFIED VISUAL]` No browser screenshot, computed style, or DOM overflow measurement was possible because no local browser executable is available.

## R13 — Hierarki banner paket, 2026-12-29 02:23 UTC

- `[REPORTED BY USER]` Arah r10, r11, dan r12 terkunci. Defect r13 adalah Ultra dan Paket Lulus / MAX terlihat sama, sehingga jarak flagship tidak terbaca.
- `[VERIFIED VIA TOOLS]` Working tree r12 dipertahankan tanpa reset, commit, push, deploy, atau pencetakan environment, key, dan file env.

### Akar r13

- `[VERIFIED VIA TOOLS]` Kartu publik Ultra memakai `.public-plan-featured` dengan permukaan `#0B1F4B`, aksen emas `#FFC93C`, dan elevasi yang pada hasil akhir masih terlalu dekat dengan Paket Lulus / MAX.
- `[VERIFIED VIA TOOLS]` Kartu Ultra publik belum memiliki `data-tier`, sementara kartu signed-in Ultra dan MAX berbagi treatment dark/gold yang terlalu serupa.

### Delta implementasi r13

- `upgrade.html` menaikkan cache-bust stylesheet dari `r20261229-r12` ke `r20261229-r13` dan memberi `data-tier="ultra"` pada kartu publik Ultra. Copy harga dan badge tetap sama.
- `assets/app.css` menambah satu blok r13 yang berlaku untuk kartu publik dan kartu signed-in.
- Free dipertahankan sebagai kartu kertas krem dengan border netral, harga navy, dan elevasi nol.
- Pro dipertahankan sebagai kartu biru aksi pada mobile, dengan border biru, badge terang, dan CTA terang. Aturan desktop r12 tidak diubah.
- Ultra diturunkan aksennya menjadi navy `#0B1F4B`, border emas muted `#908061`, shadow halus, harga cream `#F2E6C7` ukuran 30px, badge `#192D55` dengan ink `#EFDBA8`, dan CTA biru gelap.
- Paket Lulus / MAX menjadi flagship dengan navy terdalam `#071427`, border gold `#D5A94F`, highlight garis atas, shadow bertingkat halus, harga `#FFDA76` ukuran 36px, badge gold `#E8BF67`, CTA gold `#F7D176`, dan transparency panel `#11253F`.
- Tidak ada gradien ungu, cyan, neon, glassmorphism, grid background, FOMO, scarcity, urgensi palsu, atau harga coret yang ditambahkan.

### Rasio kontras WCAG r13

- Free body `#566071` pada `#FFFEF9` — `6.288127136:1`.
- Free heading dan harga `#0B1F4B` pada `#FFFEF9` — `15.853219895:1`.
- Free CTA `#0B1F4B` pada `#FFFFFF` — `16.008244470:1`.
- Pro body dan harga `#FFFFFF` pada `#285FE8` — `5.395203985:1`.
- Pro badge `#0B1F4B` pada `#FFFEF9` — `15.853219895:1`.
- Pro desktop body `#566071` pada `#FFFEF9` — `6.288127136:1`, dan harga aksi `#285FE8` pada `#FFFEF9` — `5.342956582:1`.
- Ultra body `#FFFFFF` pada `#0B1F4B` — `16.008244470:1`.
- Ultra price `#F2E6C7` pada `#0B1F4B` — `12.897216791:1`.
- Ultra badge `#EFDBA8` pada `#192D55` — `9.928635507:1`.
- Ultra CTA `#FFFFFF` pada `#203960` — `11.566603697:1`.
- MAX body `#FFFFFF` pada `#071427` — `18.447053114:1`.
- MAX price `#FFDA76` pada `#071427` — `13.652719026:1`.
- MAX badge `#071427` pada `#E8BF67` — `10.610864599:1`.
- MAX CTA `#071427` pada `#F7D176` — `12.593731326:1`.
- MAX transparency `#FFFFFF` pada `#11253F` — `15.438479786:1`.
- `[VERIFIED VIA TOOLS]` Semua treatment teks yang tercantum berada di atas `4.5:1`. Copy `Cocok bila...` Ultra dan MAX memakai putih pada permukaan navy dan tidak turun dari hasil r12.

### Verifikasi r13

- `[VERIFIED VIA TOOLS]` 51 dari 51 halaman target ter-parse. Setiap halaman memiliki lima tautan bottom nav, tepat satu `data-page-current="true"`, dan tepat satu `aria-current="page"`.
- `[VERIFIED VIA TOOLS]` Seluruh referensi aset lokal `/assets/...` pada 51 halaman target ter-resolve.
- `[VERIFIED VIA TOOLS]` Static overflow model menghasilkan `overflowX=0` pada lebar 320, 349, 359, 360, 390, 767, 768, 769, 1023, 1024, 1280, dan 1440px. Tabel perbandingan tetap menjadi scroller internal.
- `[VERIFIED VIA TOOLS]` Semua 19 berkas JavaScript di `assets/` lolos `node --check`. `git diff --check` lulus.
- `[VERIFIED VIA TOOLS]` Effective RAM sesi dihitung sebagai `MemAvailable + Balloon`, dengan pembacaan `569400 kB + 5382672 kB = 5952072 kB`. Gate tidak memakai `MemAvailable` mentah.
- `[UNVERIFIED VISUAL]` Screenshot asli belum diambil. Chromium lokal gagal start pada sandbox dengan `Operation not permitted`, sehingga warna ter-render, tinggi aktual, dan `scrollWidth` DOM belum diklaim sebagai hasil browser. Screenshot koordinator tetap menjadi sumber visual.

### Verdict r13

**VERDICT — HIERARKI FREE < PRO < ULTRA < PAKET LULUS MAX DITUTUP SECARA STATIS. ULTRA DIBERI JARAK AKSEN DAN ELEVASI, MAX MENJADI NAVY TERDALAM DENGAN GOLD TERKAYA, COPY DAN HARGA TETAP, KONTRAS SEMUA TREATMENT YANG DIAUDIT DI ATAS 4.5:1, FREE DAN PRO TIDAK DIREGRESIKAN, DAN WORKING TREE R12 DIPERTAHANKAN. VISUAL RUNTIME TETAP `[UNVERIFIED VISUAL]`.**

## R12 — Copy kontras kartu Paket Lulus

- `[VERIFIED VIA TOOLS]` Akar cascade: `.upgrade-page .public-plan > p:not(.public-price)` cocok dengan `.mobile-plan-fit` Paket Lulus, dengan spesifisitas `(0,3,1)`. Spesifisitas ini lebih kuat daripada `.upgrade-page .public-plan-max > .mobile-plan-fit` `(0,3,0)`. Hasilnya warna yang benar-benar menang tetap abu `#566071` di permukaan navy `#0B1F4B`, walaupun deklarasi putih spesifik Max sudah ada.
- `[VERIFIED VIA TOOLS]` Perbaikan satu token selector di `assets/app.css` menargetkan `.upgrade-page .public-plan-max > p.mobile-plan-fit` `(0,3,1)`. Selector ini sekarang menang di cascade dan menampilkan copy sebagai `#FFF`. CSS selektor lain, warna flagship navy/gold, isi teks, padding, urutan kartu, dan layout desktop tetap.
- `[VERIFIED VIA TOOLS]` `upgrade.html` hanya memperbarui cache-bust stylesheet dari `r20261229-r11` ke `r20261229-r12`. Perubahan pada dua berkas ini adalah seluruh delta implementasi r12. R12 tidak mengubah JavaScript.

### R12 contrast calculation and verification boundary

- `[VERIFIED VIA TOOLS]` Rasio dihitung dari nilai sRGB hasil komputasi luminans relatif WCAG `(Lterang + 0.05) / (Lgelap + 0.05)` tanpa pembulatan sebelum pengujian ambang 4.5:1.
  - Paket Free, teks `#566071` pada `#FFFEF9` — sebelum `6.288127136:1`, sesudah `6.288127136:1`.
  - Paket Pro, teks `#FFFFFF` pada `#285FE8` — sebelum `5.395203985:1`, sesudah `5.395203985:1`. Rasio Pro r10 tidak berubah.
  - Paket Ultra, teks `#FFFFFF` pada `#0B1F4B` — sebelum `16.008244470:1`, sesudah `16.008244470:1`. Rasio Ultra r10 tidak berubah.
  - Paket Lulus / Max, teks `#566071` pada `#0B1F4B` — sebelum `2.521135396:1`. Teks `#FFFFFF` pada navy flagship yang sama sesudah fix — `16.008244470:1`.
- `[VERIFIED VIA TOOLS]` Parser memeriksa 51 halaman target, satu bottom nav lima tautan, satu `data-page-current="true"`, dan satu `aria-current="page"` per halaman, serta resolusi seluruh referensi aset lokal. Seluruh 19 berkas JavaScript di `assets/` lolos `node --check`. R12 tidak menyentuh JavaScript. `git diff --check` lulus.
- `[VERIFIED VIA TOOLS]` Audit cascade dua snapshot CSS memverifikasi warna kartu dan teks fit keempat tier pada breakpoint mobile, selector sebelum dan sesudah R12, serta delapan lebar mobile di antara 320px dan 768px. Batas grid kartu, padding, kartu, dan lima lajur nav memberikan `overflowX=0` secara statis; teks fit dapat membungkus dalam kartu. Tabel perbandingan memiliki scroller internal. Ini adalah pemeriksaan sumber dan ukuran font kartu, bukan pengukuran `scrollWidth` DOM.
- `[VERIFIED VIA TOOLS]` Pada viewport desktop mulai 769px, `.mobile-plan-fit` tersembunyi pada semua tier karena aturan dasar `display: none`. Paragraf deskripsi Paket Lulus yang tetap terlihat pada kartu navy desktop tetap berkontras `16.008244470:1`. Karena copy fit tersembunyi pada desktop, tidak ada klaim rasio visual untuk copy fit tersembunyi.
- `[UNVERIFIED VISUAL]` Chromium headless lokal gagal saat inisialisasi sandbox. Percobaan browser alternatif juga dihentikan oleh kebijakan domain WebGL Hatch. Screenshot aktual, warna ter-render di browser, dan `overflowX` DOM runtime belum dapat diverifikasi di sesi ini.
- `[VERIFIED VIA TOOLS]` Pekerjaan dilanjutkan dengan pagu MemAvailable mentah dikesampingkan. Memori efektif diperiksa sebagai `MemAvailable + Balloon`, menghasilkan `6,496,700 kB`.


## R11 — Delta defect-only

- `[VERIFIED VIA TOOLS]` `index.html` menambah `#homeBootMsg` di bawah grid enam tile. Mobile boot error diarahkan ke baris ini agar notice ikut alur dokumen dan tidak menutup tile atau bottom nav.
- `[VERIFIED VIA TOOLS]` `assets/app.js` memilih notice mobile berdasarkan breakpoint dan mempertahankan `#loginMsg` untuk desktop. Tidak ada perubahan endpoint aplikasi atau key storage.
- `[VERIFIED VIA TOOLS]` `assets/app.css` menambah satu blok R11 `max-width: 768px` untuk placement notice dan normalisasi tracking, word spacing, serta line-height pada teks kartu dan state mobile. Tidak ada aturan desktop baru.
- `[VERIFIED VIA TOOLS]` `assets/inline/leaderboard.js` mengubah resource dari `/api/leaderboard/public` ke `https://api.luluscpns.biz.id/api/leaderboard` dan menerima payload `leaders` yang sudah dipakai loader aplikasi.
- `[VERIFIED VIA TOOLS]` Cache-bust `app.css` dinaikkan ke `r20261229-r11` pada `index.html`, `upgrade.html`, `bonus.html`, dan `skb.html`. Cache-bust script leaderboard dinaikkan pada `leaderboard.html`.
- `[VERIFIED VIA TOOLS]` `CHECKPOINT-V4.md`, `DIFF-INVENTORY-V4.md`, dan `assets/logo-seal.svg` disertakan melalui jalur `git diff --no-index` karena Git index sandbox read-only.

### R11 verification boundary

- `[VERIFIED VIA TOOLS]` 51 halaman target ter-parse. Nav, `data-page-current`, dan `aria-current` masing-masing tepat satu per halaman. Semua referensi aset lokal ter-resolve.
- `[VERIFIED VIA TOOLS]` Semua JavaScript di `assets/` lolos `node --check`. Harness boot mobile dan desktop memverifikasi target notice serta retry CTA. `git diff --check` lulus.
- `[UNVERIFIED VISUAL]` Browser lokal tidak dapat start karena `Hatch WebGL domain policy is required for browser startup`. `overflowX=0` dan screenshot 390px harus dibaca dari screenshot koordinator.
- `[VERIFIED VIA TOOLS]` Effective memory memakai `MemAvailable + Balloon`, bukan `MemAvailable` mentah. Pembacaan sesi adalah `5,310,284 kB`.


## R9 — Batch mobile shell + tryout state

### Elemen ditambahkan atau dipindah

- `[VERIFIED VIA TOOLS]` Bottom nav mobile dinormalisasi pada 51 halaman target menjadi lima item tetap. Urutannya Beranda, Tryout, Drill, Analisis, dan Akun. Ikon seal/wordmark header dan footer yang sudah ada dipertahankan.
- `[VERIFIED VIA TOOLS]` `assets/brand.css` mendapat aturan mobile bersama pada `max-width: 768px`. Aturan ini memberi latar `#F8F6EF`, surface `#FFFEF9`, bottom nav fixed, ruang bawah konten, kartu 8px, dan focus-visible gold untuk brand.
- `[VERIFIED VIA TOOLS]` `assets/app.css` mendapat aturan tryout mobile pada `max-width: 768px`. Progress memakai track 4px dengan highlight gold. Toolbar dan exam navigation memakai tinggi minimum 48px, border 1px, radius 6px, serta CTA Lanjut berwarna gold.
- `[VERIFIED VIA TOOLS]` Warna latar Pro mobile disetel ke `#285FE8` agar teks putih pada copy `Cocok bila...` mencapai rasio kontras 5.395:1.
- `[VERIFIED VIA TOOLS]` State kosong tryout ditambahkan ke empat dialog tryout. State menampilkan label, heading, penjelasan kondisi belum login/belum ada sesi, dan satu tautan lanjut.

### Logika diperbaiki

- `[VERIFIED VIA TOOLS]` `assets/app.js` berhenti melakukan auto-scroll saat `showError` dipanggil tanpa opsi. Opsi `{scroll:true}` hanya dipakai pada aksi yang memang membutuhkan fokus error.
- `[VERIFIED VIA TOOLS]` `assets/tryout.js` menolak payload sesi yang tidak lengkap sebelum `renderTQ`, sehingga `Soal /`, kotak stem, dan panel opsi tidak dirender dalam keadaan kosong.
- `[VERIFIED VIA TOOLS]` `assets/navigation.js` menghapus current marker ganda lalu menetapkan satu current marker sesuai viewport atau dialog tryout.
- `[VERIFIED VIA TOOLS]` Tautan login rusak pada `cek-pendaftar.html` diarahkan ke `/?ref=web#login`, tanpa mengubah endpoint backend.

### Verifikasi dan batas

- `[VERIFIED VIA TOOLS]` 51 halaman target lolos parser HTML, referensi aset lokal `/assets/...` tidak ada yang hilang, JavaScript yang disentuh lolos `node --check`, dan `git diff --check` lulus.
- `[UNVERIFIED VISUAL]` Browser screenshot 390px dan pembanding desktop belum tersedia karena runtime Chromium lokal ditolak kebijakan WebGL. Perubahan desktop di r9 sendiri dibatasi blok `max-width: 768px` pada CSS, selain markup ARIA/nav dan perbaikan JavaScript.

## Checkpoint r8 — delta presentasi mobile

- `[VERIFIED VIA TOOLS]` R8 hanya menambah satu blok `@media (max-width: 768px)` pada `assets/app.css:1295-1448` dengan 155 baris delta terhadap snapshot r7. Prefix r7 tidak berubah.
- `[VERIFIED VIA TOOLS]` Tidak ada perubahan r8 pada `index.html`, `upgrade.html`, JavaScript, ID, endpoint, key `localStorage`, atau halaman lain. Working tree luas yang tercatat di bawah berasal dari checkpoint sebelumnya.
- `[VERIFIED VIA TOOLS]` Delta r8 menangani empat area presentasi. State nav dialog tryout, urutan banner paket, offset notice offline, dan motion mobile.
- `[VERIFIED VIA TOOLS]` R8 tidak menambah aset, tidak menghapus aset, tidak mengubah harga, dan tidak mengubah badge. Rujukan lokal `/assets/...` pada halaman target tetap tersedia.
- `[UNVERIFIED VISUAL]` Tidak ada screenshot baru karena Chromium lokal ditolak oleh kebijakan `Hatch WebGL domain policy`. Koordinator harus mengulang screenshot 390px dan 1440px.

- Snapshot awal 2026-12-28 UTC. `git diff --stat` menunjukkan 58 tracked files, 1.258 insertions, 846 deletions. Satu aset baru `assets/logo-seal.svg` menjadikan 59 jalur berubah sebelum dokumen ini.
- HEAD terverifikasi `1cf2f42`. Objek commit `44ec768` tidak tersedia di repo lokal, jadi hubungan ancestry tidak bisa diverifikasi.
- Perubahan tersebar di halaman HTML, `assets/{admin,app,brand,content,result}.css`, `UPGRADE_LOG.md`, serta aset logo. Inventory ini diringkas dari stat dan grep, tanpa audit manual tiap halaman.

## Dihapus atau dipindah

- Favicon lama `/favicon.svg` diganti rujukan presentasi ke `/assets/logo-seal.svg` pada halaman yang berubah. Logo seal baru dipakai untuk favicon, brand, dan footer.
- Navigasi utama mobile lima tautan ditambahkan sebelum footer di halaman-halaman publik yang disentuh. Beberapa header brand dan footer logo dipindah atau dirapikan ke markup bersama.
- Dekorasi visual lama seperti shimmer, sparkles, bayangan berat, radius besar, dan beberapa gradien pada CSS tema diganti treatment lebih datar dan responsif. Inline styling khusus kartu Max di `upgrade.html` dihapus dan ditangani stylesheet bersama.
- Kartu harga dan tabel perbandingan upgrade ditata ulang, termasuk pembungkus scroll tabel dan kolom Paket Lulus. Label harga dirapatkan untuk keterbacaan.
- Copy lama `10.000+` atau `10.095` pada sejumlah metadata diganti klaim `12.765` soal SKD dan `54.497` total soal, 19 bidang SKB. Perubahan angka adalah copy yang diminta pada tree ini dan belum diverifikasi terhadap sumber data.

## Must-not-lose

- Pertahankan guest tryout guard, navigator 110 nomor, panel nomor tryout desktop dan tampilan mobile, dialog, offline tryout, banner pembayaran ditolak, halaman admin, leaderboard login-only, serta Paket Lulus sebagai paket flagship.
- Pertahankan konten dan jalur pengguna latihan SKD/SKB, tryout CAT, login, pilihan paket dan pembayaran, analisis, bonus/referral, leaderboard, serta navigasi footer.
- Pertahankan struktur data dan hook fungsional yang sudah ada, termasuk ID elemen, endpoint, serta pemuatan script. Permintaan sesi ini melarang perubahan logika JS, ID, dan endpoint.
- Pertahankan harga dan badge paket Free, Pro, Ultra, serta Paket Lulus, berikut perbandingan kuota dan masa aktif yang tampak pada `upgrade.html`.
- Pastikan seluruh penggunaan brand menunjuk ke `assets/logo-seal.svg` yang tersedia.
- Versi cache stylesheet dinaikkan untuk tiga halaman target agar browser meminta CSS V4 terbaru.

## Checkpoint mobile app — 2026-12-28

- `[VERIFIED]` Tiga layar checkpoint dibangun pada dua halaman target dan satu dialog tryout existing. `index.html` menambah layar app mobile di atas konten lama. `upgrade.html` menambah header app dan presentasi tier mobile. `assets/app.css` menambah blok presentasi mobile max-width 768px.
- `[VERIFIED]` `index.html` dan `upgrade.html` menambah bottom nav mobile dengan ikon dan label app. Index memakai Beranda/Tryout/Drill/Analisis/Akun. Upgrade memakai Beranda/Tryout/Drill/Analisis/Paket agar state Paket tetap dapat ditandai aktif seperti referensi paket.
- `[VERIFIED]` Dialog `#tryoutOverlay` di kedua halaman mendapat brand mobile dan bottom nav presentasi. Semua hook tryout yang sudah ada dipertahankan.
- `[VERIFIED]` Konten marketing/SEO lama index tidak dihapus. Layar app mobile hanya menjadi bagian awal DOM dan konten lama tetap sesudahnya.
- `[VERIFIED]` Tidak ada file JavaScript, endpoint, key localStorage, atau ID lama yang diubah. Aset baru dari sesi sebelumnya `assets/logo-seal.svg` tetap dipakai.
- `[UNVERIFIED VISUAL]` Screenshot browser belum tersedia. Layout 390px dan pembanding desktop 1440px masih perlu pemeriksaan koordinator.


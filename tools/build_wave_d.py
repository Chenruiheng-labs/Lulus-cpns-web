#!/usr/bin/env python3
"""Wave D long-tail landing pages (12-30). Same chrome as cara-lulus-skd.html."""
import json, pathlib

WEB = "/workspace/lulus-web"

HEAD = """<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE} | LulusCPNS Bot</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="https://luluscpns.biz.id/{SLUG}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta name="theme-color" content="#0B2A6B">
<meta property="og:title" content="{TITLE} | LulusCPNS Bot">
<meta property="og:description" content="{DESC}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://luluscpns.biz.id/{SLUG}">
<meta property="og:image" content="https://luluscpns.biz.id/og-image-v2.png">
<meta property="og:locale" content="id_ID">
<meta property="og:site_name" content="Lulus CPNS">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Lulus CPNS">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{TITLE}">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="https://luluscpns.biz.id/og-image-v2.png">
<meta name="robots" content="index, follow">
<script type="application/ld+json">
{JSONLD}
</script>

<link rel="stylesheet" href="/assets/brand.css?v=r20261227">
<link rel="stylesheet" href="/assets/content.css?v=r20261227">
</head>
<body class="article">
<a class="skip" href="#main">Langsung ke konten</a>
<header class="hero">
  <div class="logoRow">
    <a class="brand" href="/">
      <img src="/favicon.svg" width="58" height="58" alt="">
      <h1><span class="lulus">LULUS</span> CPNS<span class="subject"> — {H1SUB}</span></h1>
    </a>
    <button id="burger" aria-label="Menu" aria-expanded="false" aria-controls="drawer" aria-haspopup="dialog" onclick="toggleMenu()">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
    </button>
  </div>
  <div class="tagline">Gas latihan, sat-set lulus!</div>
  <div class="sub">{SUB}</div>
</header>
<dialog id="drawer" aria-labelledby="menuTitle">
  <div class="row"><h2 id="menuTitle">Menu</h2><button aria-label="Tutup menu" onclick="toggleMenu()">✕</button></div>
  <nav aria-label="Menu utama">
    <a data-channel href="https://t.me/lulus_cpns">Channel Telegram</a>
  </nav>
</dialog>
<nav class="chips" aria-label="Panduan CPNS"><a href="/panduan-cpns-2026">Panduan</a><a href="/rangkuman-materi-skd">Rangkuman</a><a href="/cara-belajar-cpns-pemula">Cara Belajar</a><a href="/cek-hasil-skd">Hasil SKD</a><a href="/">Beranda</a><a href="/kisi-kisi-skd-2026">Kisi-Kisi</a><a href="/passing-grade-cpns-2026">Passing Grade</a><a href="/contoh-soal-skd">Contoh Soal</a><a href="/formasi-cpns-2026">Formasi</a><a href="/jadwal-cpns-2026">Jadwal</a><a href="/latihan-soal-skd">Latihan Soal</a><a href="/tips-lulus-skd">Tips Lulus</a></nav>
<main id="main">
<div class="note"><b>Catatan:</b> Halaman ini adalah ringkasan edukatif dari platform latihan privat <b>Lulus CPNS</b> — bukan situs resmi BKN/KemenPANRB. Untuk keputusan &amp; pengumuman resmi, selalu cek sscasn.bkn.go.id dan JDIH KemenPANRB.</div>
{BODY}
<p class="related"><b>Lanjutkan baca:</b> {RELATED}</p>
</main>
<footer class="site-footer">
  <div class="footer-original"><span><a href="/privacy" style="color:var(--mut)">Kebijakan Privasi</a> · </span><span>Lulus CPNS · @Lulus_cpns_bot · </span><span>KepmenPANRB 674/2026</span></div>
  <div class="footer-columns" aria-label="Tautan situs">
    <div class="footer-brand">
      <a class="footer-logo" href="/" aria-label="Lulus CPNS — beranda"><img src="/favicon.svg" width="34" height="34" alt=""><span>LULUS CPNS</span></a>
      <p>Teman latihan SKD dan SKB CPNS melalui web dan bot Telegram.</p>
    </div>
    <div class="footer-group"><h2>Menu</h2><a href="/">Beranda</a><a href="/latihan-soal-skd.html">Latihan SKD</a><a href="/skb.html">Latihan SKB</a><a href="/upgrade.html">Upgrade</a></div>
    <div class="footer-group"><h2>Bantuan</h2><a href="/panduan-cpns-2026.html">Panduan CPNS</a><a href="/rangkuman-materi-skd.html">Rangkuman SKD</a><a href="/cara-belajar-cpns-pemula.html">Cara belajar</a><a href="/cek-hasil-skd.html">Cek hasil SKD</a></div>
    <div class="footer-group"><h2>Legal</h2><a href="/privacy.html">Kebijakan privasi</a><a href="https://t.me/Lulus_cpns_bot">@Lulus_cpns_bot</a><span>KepmenPANRB 674/2026</span></div>
  </div>
  <p class="footer-bottom">Lulus CPNS · latihan berbasis soal dan simulasi CAT</p>
</footer>
<script src="/assets/navigation.js?v=nx5"></script>
</body>
</html>"""

def jsonld(slug, title, faqs):
    org = {"@type":"Organization","name":"LulusCPNS Bot","url":"https://luluscpns.biz.id/",
           "sameAs":["https://t.me/Lulus_cpns_bot"],
           "description":"Platform latihan soal CPNS: SKD (TWK/TIU/TKP) dan SKB per jurusan, simulasi CAT, bot Telegram @Lulus_cpns_bot.",
           "@id":"https://luluscpns.biz.id/#org"}
    site = {"@type":"WebSite","@id":"https://luluscpns.biz.id/#site","url":"https://luluscpns.biz.id/",
            "name":"Lulus CPNS","publisher":{"@id":"https://luluscpns.biz.id/#org"},"inLanguage":"id-ID"}
    page = {"@type":"WebPage","@id":f"https://luluscpns.biz.id/{slug}#page",
            "url":f"https://luluscpns.biz.id/{slug}","name":title,
            "isPartOf":{"@id":"https://luluscpns.biz.id/#site"},"inLanguage":"id-ID"}
    crumb = {"@type":"BreadcrumbList","@id":f"https://luluscpns.biz.id/{slug}#breadcrumb",
             "itemListElement":[{"@type":"ListItem","position":1,"name":"Beranda","item":"https://luluscpns.biz.id/"},
                                {"@type":"ListItem","position":2,"name":title,"item":f"https://luluscpns.biz.id/{slug}"}]}
    faq = {"@type":"FAQPage","@id":f"https://luluscpns.biz.id/{slug}#faq",
           "mainEntity":[{"@type":"Question","name":q,
             "acceptedAnswer":{"@type":"Answer","text":a}} for q, a in faqs]}
    return json.dumps({"@context":"https://schema.org","@graph":[org,site,page,crumb,faq]}, ensure_ascii=False, indent=2)

PAGES = []

# 1 — Perbedaan SKD vs SKB
PAGES.append(dict(
    slug="perbedaan-skd-skb",
    title="Perbedaan SKD dan SKB CPNS 2026: Materi, Jumlah Soal, dan Seleksi",
    desc="Perbedaan SKD dan SKB CPNS 2026: SKD 110 soal 100 menit (TWK/TIU/TKP, ambang 166), SKB 100 soal 90 menit sesuai jurusan, dijalankan berurutan dengan CAT BKN.",
    h1sub="Perbedaan SKD &amp; SKB 2026",
    sub="Struktur, jumlah soal, ambang, dan urutan seleksi — sekali baca paham.",
    body=[
        ("SKD dan SKB adalah dua tahap berbeda","Seleksi kompetensi dasar ASN 2026 berjalan dua tahap dengan CAT (komputer). <b>SKD</b> (Seleksi Kompetensi Dasar) menguji pengetahuan umum semua formasi. <b>SKB</b> (Seleksi Kompetensi Bidang) menguji materi sesuai jenis formasi yang Anda pilih. Anda harus <b>lulus SKD dulu</b> baru diundang ke SKB."),
        ("Perbandingan lengkap","<table><tr><th></th><th>SKD</th><th>SKB</th></tr><tr><td>Materi</td><td>TWK, TIU, TKP (sama untuk semua)</td><td>Materi bidang/jurusan (Akuntansi, TI, Hukum, dll.)</td></tr><tr><td>Jumlah soal</td><td>110 soal</td><td>100 soal</td></tr><tr><td>Durasi</td><td>100 menit</td><td>90 menit</td></tr><tr><td>Sifat</td><td>Ada ambang per subtes</td><td>Nilai kompetitif, tanpa ambang resmi</td></tr><tr><td>Tipe soal</td><td>Pilihan ganda + TKP penilaian sikap</td><td>Pilihan ganda bidang</td></tr></table>"),
        ("Ambang SKD yang wajib Anda lewati","TWK ≥ 65, TIU ≥ 80, SKD ≥ 166 dari 550 — sesuai KepmenPANRB 674/2026. Ketiganya harus lolos sekaligus. SKB tidak punya ambang resmi: peringkat terbaik per formasi yang lanjut, jadi setiap poin SKB berharga."),
        ("Yang diuji di SKB per jenis formasi","Umum (Bahasa Indonesia/Inggris, Wawasan ASN), FH (Hukum Administrasi, Perdata, Pidana), Ekonomi (Akuntansi, Manajemen, Statistika), TI (Sistem Informasi, Jaringan, Basis Data), Kesehatan, Kehutanan, Pendidikan, Teknik, dan lainnya — total 19 bidang. Detail di <a href=\"/skb\">latihan SKB per bidang</a>."),
        ("Strategi: jangan sepelekan TKP","Banyak peserta fokus SKB lupa TKP. Padahal TKP 45 soal tanpa jawaban salah bisa menyumbang 180–200 poin SKD — sering penentu lolos ambang 166. Selesaikan SKD dengan aman, lalu beralih penuh ke materi bidang."),
    ],
    faqs=[("Apakah SKB dijalankan di hari yang sama dengan SKD?",
           "Tidak. SKD dilaksanakan dulu oleh BKN; hasilnya diumumkan, lalu SKB dijalankan oleh instansi pengguna (KemenPANRB/KL) untuk peserta yang lulus SKD."),
          ("Mana yang lebih sulit, SKD atau SKB?",
           "SKD lebih sulit secara kompetisi karena ambangnya nasional dan pesaingnya semua formasi; SKB lebih spesifik jurusan — bagi yang kuat materinya, SKB bisa lebih mudah."),
          ("Apakah nilai SKD dibawa ke SKB?",
           "Tidak digabung per soal. Nilai akhir berasal dari peringkat SKB; SKD hanya gerbang lolos-tidak-lolos per ambang.")],
    related='<a href="/skb">Latihan SKB per Bidang</a> · <a href="/kisi-kisi-skd-2026">Kisi-Kisi SKD 2026</a> · <a href="/cara-lulus-skd">Cara Lulus SKD</a>',
))

# 2 — Contoh soal silogisme
PAGES.append(dict(
    slug="contoh-soal-silogisme",
    title="Contoh Soal Silogisme TIU CPNS 2026 + Trik Venn & Pembahasan",
    desc="Contoh soal silogisme TIU SKD CPNS 2026 beserta pembahasan langkah demi langkah: premis mayor-minor, penarikan kesimpulan, dan trik cepat diagram Venn.",
    h1sub="Contoh Soal Silogisme TIU 2026",
    sub="12 soal + pembahasan: dari premis dasar sampai trik cepat ujian.",
    body=[
        ("Cara kerja soal silogisme","Silogisme memberi dua pernyataan (premis) dan menuntut satu kesimpulan yang <b>pasti</b>. Jawaban yang hanya <i>mungkin</i> benar adalah jebakan. Kuncinya: jangan tambah pengetahuan di luar premis."),
        ("Contoh 1 — pola dasar","Semua ASN wajib netral. Sari adalah ASN. Kesimpulan: <b>Sari wajib netral</b> (pasti benar). Variasi yang MENJEBAK: 'Semua yang netral adalah ASN' — arah kebalikan tidak otomatis benar."),
        ("Contoh 2 — 'sebagian'","Semua pegawai hadir rapat. Sebagian pegawai menerima sertifikat. Kesimpulan pasti: <b>sebagian yang hadir rapat menerima sertifikat</b>. Jebakan: 'Semua penerima sertifikat hadir' — tidak bisa dipastikan."),
        ("Contoh 3 — negasi","Tidak semua pelamar lulus psikotes. Kesimpulan pasti: <b>ada pelamar yang tidak lulus psikotes</b> (minimal satu)."),
        ("Contoh 4 — rantai ( hypothetical )","Jika hujan, jalan basah. Jalan tidak basah. Kesimpulan pasti: <b>tidak hujan</b> (modus tollens — penarikan dari penyangkalan konsekuensi)."),
        ("Trik cepat ujian: diagram Venn 10 detik","Gambar lingkaran: premis 'semua A adalah B' = lingkaran A di dalam B. 'Sebagian' = dua lingkaran beririsan. Setelah tergambar, baca pilihan jawaban dan buang yang keluar dari diagram. Latihan rutin membuat pola berulang terlihat dalam hitungan detik."),
        ("Latihan terarah","Ambang TIU 2026 adalah 80 — silogisme termasuk materi penalaran yang paling sering muncul. Latih 10 soal/hari dengan pembahasan di <a href=\"/latihan-tiu-silogisme\">latihan silogisme</a> kami."),
    ],
    faqs=[("Apa itu silogisme dalam TIU CPNS?",
           "Soal penalaran yang memberi dua premis dan menuntut satu kesimpulan yang pasti benar. Peserta harus tahan dari jebakan kesimpulan yang hanya mungkin benar."),
          ("Bagaimana cara cepat menjawab silogisme?",
           "Ubah premis jadi diagram Venn sederhana, lalu uji tiap pilihan terhadap diagram. Buang pilihan yang menambah informasi baru atau membalik arah 'semua'."),
          ("Apakah silogisme termasuk kisi-kisi 2026?",
           "Ya — penalaran logis/silogisme termasuk 10 materi inti TIU sesuai KepmenPANRB 674/2026.")],
    related='<a href="/latihan-tiu-silogisme">Latihan Silogisme Interaktif</a> · <a href="/latihan-tiu">10 Materi TIU</a> · <a href="/contoh-soal-skd">Contoh Soal SKD Lainnya</a>',
))

# 3 — Cara menghitung nilai SKD
PAGES.append(dict(
    slug="cara-menghitung-nilai-skd",
    title="Cara Menghitung Nilai SKD CPNS 2026: Rumus TWK, TIU, TKP",
    desc="Cara menghitung nilai SKD CPNS 2026: skor maksimal TWK 150 / TIU 175 / TKP 225 (total 550), rumus konversi per subtes, dan contoh perhitungan lengkap.",
    h1sub="Rumus Nilai SKD 2026",
    sub="Dari jumlah benar ke skor 550 — hitung sendiri nilai Anda.",
    body=[
        ("Tiga subtes, tiga bobot berbeda","Nilai SKD maksimal 550. Yang resmi dan pasti adalah <b>skor maksimal per subtes</b> di sistem CAT BKN, bukan rumus konversi tersembunyi:"),
        ("Kerangka skor per subtes","<ul><li><b>TWK</b>: 30 soal, maksimal 150 poin (5 poin/soal benar)</li><li><b>TIU</b>: 35 soal, maksimal 175 poin (5 poin/soal benar)</li><li><b>TKP</b>: 45 soal, maksimal 225 poin (setiap soal dinilai 1–5, tidak ada jawaban salah)</li></ul>Total maksimal 150 + 175 + 225 = <b>550 poin</b>. Rumus: TWK = benar × 5; TIU = benar × 5; TKP = jumlah nilai 1–5 seluruh soal."),
        ("Contoh perhitungan","Anda benar 26 TWK (130), 29 TIU (145), TKP rata-rata 3,9 × 45 ≈ 176. Total ≈ 451. Bandingkan ambang: TWK 130 ≥ 65 ✓, TIU 145 ≥ 80 ✓, SKD 451 ≥ 166 ✓ — lolos SKD dengan aman."),
        ("Cek cepat dengan kalkulator","Masukkan jawaban tryout Anda ke <a href=\"/kalkulator-nilai\">kalkulator nilai SKD</a> dan lihat langsung jarak Anda ke ambang per subtes, tanpa hitung manual."),
        ("Ambang vs skor aman","Ambang lulus SKD (TWK 65 / TIU 80 / SKD 166) hanya syarat minimal. Formasi besar biasanya menuntut 300–450+. Lihat standar per instansi di <a href=\"/passing-grade-cpns-2026\">passing grade CPNS 2026</a>."),
    ],
    faqs=[("Berapa maksimal nilai SKD CPNS?",
           "550 poin total: TWK maksimal 150, TIU 175, TKP 225."),
          ("Berapa poin per soal TWK dan TIU?",
           "Masing-masing 5 poin per soal benar (30 soal × 5 = 150 TWK; 35 soal × 5 = 175 TIU)."),
          ("Apakah soal TKP ada nilai salah?",
           "Tidak. TKP dinilai 1–5 per opsi tanpa jawaban salah, sehingga selalu dijawab penuh 45 soal.")],
    related='<a href="/kalkulator-nilai">Kalkulator Nilai SKD</a> · <a href="/passing-grade-cpns-2026">Passing Grade 2026</a> · <a href="/cara-lulus-skd">Cara Lulus SKD</a>',
))

# 4 — Apa itu TKP
PAGES.append(dict(
    slug="apa-itu-tkp",
    title="Apa Itu TKP CPNS? Nilai 1–5, Aspek yang Diuji & Contoh Soal 2026",
    desc="TKP CPNS 2026 dijelaskan: Tes Karakteristik Pribadi 45 soal tanpa jawaban salah, nilai 1–5 per opsi, 225 poin maksimal, dan contoh soal dengan pembahasan memilih opsi paling konstruktif.",
    h1sub="Apa Itu TKP CPNS 2026",
    sub="Subtes paling 'murah' untuk poin — asal Anda tahu logika penilaiannya.",
    body=[
        ("Definisi singkat","<b>TKP (Tes Karakteristik Pribadi)</b> adalah subtes ketiga SKD: 45 soal situasi kerja, tiap opsi bernilai 1–5, <b>tidak ada jawaban salah</b>. Total maksimal 225 poin dari 550 — hampir separuh nilai SKD tanpa risiko salah."),
        ("Aspek yang diuji","KepmenPANRB 674/2026 menilai karakter ASN melalui nilai utama: <b>Teknologi Informasi &amp; Komunikasi</b>, <b>Pelayanan Publik</b>, <b>Profesionalisme berkelanjutan</b>, <b>Anti-Radikalisme</b>, <b>Sosial Budaya</b>, dan <b>Jejaring Kerja</b> — plus sub-aspek seperti integritas, tanggung jawab, dan etika kerja."),
        ("Cara penilaiannya","Setiap soal memuat satu situasi dan 4–5 tindakan. Opsi paling konstruktif = 5, paling pasif/destruktif = 1. Panjang kalimat opsi <b>bukan</b> petunjuk — yang dinilai substansi tindakannya."),
        ("Contoh soal + pembahasan","<i>Rekan kerja Anda terlambat mengirim data saat Anda menyiapkan laporan mendesak. Tindakan paling tepat?</i> Opsi terbaik (nilai 5): <b>hubungi rekan, konfirmasi ulang tenggat, tawarkan bantuan dan siapkan rencana cadangan</b> — konstruktif, kolaboratif, tetap fokus pada hasil. Nilai rendah: menunggu tanpa tindakan, atau melaporkan rekan sebelum komunikasi."),
        ("Strategi menjawab","Pilih opsi yang: berpihak pada <b>pelayanan publik</b>, menunjukkan <b>inisiatif dalam batas prosedur</b>, <b>kolaboratif</b> tapi tidak melanggar aturan, dan <b>tenang di bawah tekanan</b>. Jawab semua 45 soal — kosong = 1 poin."),
        ("Latihan dengan skor bobot","Latihan TKP kami menampilkan bobot 1–5 tiap opsi setelah menjawab, jadi Anda mempelajari logika penilaiannya langsung — <a href=\"/\">mulai di beranda</a>."),
    ],
    faqs=[("Apakah TKP bisa gagal?",
           "Tidak ada nilai salah di TKP, tapi SKD bisa gagal karena total. Ambang TKP tidak berdiri sendiri di 2026 — yang wajib adalah TWK 65, TIU 80, dan SKD 166."),
          ("Apakah menjawab jujur di TKP bisa merugikan?",
           "Jawab sesuai karakter terbaik seorang ASN (konstruktif, pro-pelayanan). Opsi 'jujur tapi pasif' (menunggu, menghindar) memang bernilai rendah — itu bagian dari desain tes, bukan kebohongan."),
          ("Berapa target skor TKP yang aman?",
           "Rata-rata 3,9–4,3 per soal (≈175–195 poin) realistis dengan latihan membaca logika opsi.")],
    related='<a href="/contoh-soal-skd">Contoh Soal SKD</a> · <a href="/kisi-kisi-skd-2026">Kisi-Kisi 2026</a> · <a href="/tips-lulus-skd">Tips Lulus SKD</a>',
))

# 5 — Berapa skor lulus SKD
PAGES.append(dict(
    slug="berapa-skor-lulus-skd",
    title="Berapa Skor Lulus SKD CPNS 2026? Ambang 166 & Skor Aman per Formasi",
    desc="Skor lulus SKD CPNS 2026: ambang resmi TWK 65, TIU 80, SKD 166 dari 550 (KepmenPANRB 674/2026) — plus skor aman realistis 300–450+ per jenis formasi.",
    h1sub="Skor Lulus SKD 2026",
    sub="Ambang resmi vs skor aman — jangan berhenti di angka minimal.",
    body=[
        ("Ambang resmi 2026","Sesuai KepmenPANRB 674/2026, peserta dinyatakan lulus SKD bila: <b>TWK ≥ 65</b> (maks 150), <b>TIU ≥ 80</b> (maks 175), dan <b>SKD ≥ 166</b> (maks 550). Tiga ambang wajib lolos sekaligus."),
        ("Ambang ≠ skor yang menjamin","Lulus ambang hanya membawa Anda ke tahap SKB — urutan kemudian ditentukan kompetisi. Formasi dengan pendaftar ribuan biasanya realitasnya 300–450+. Formasi langka bisa lolos dengan 200-an. Cek riwayat di <a href=\"/passing-grade-cpns-2026\">passing grade per instansi</a>."),
        ("Rambu skor aman","<ul><li><b>200–250:</b> lolos ambang, tapi rawan di formasi ramai</li><li><b>300–350:</b> kompetitif untuk banyak formasi menengah</li><li><b>400–450+:</b> kuat di formasi besar — capai dengan TKP maksimal + TIU 120+</li></ul>"),
        ("Matematika target 450+","Contoh komposisi aman: TWK 130 (26 benar) + TIU 145 (29 benar) + TKP 180 (rata-rata 4,0) = 455. Perhatikan TKP menyumbang hampir 40% total — itulah kenapa TKP dilatih lebih dulu."),
        ("Ukur sejak sekarang","Tryout CAT gratis 110 soal di <a href=\"/\">Lulus CPNS</a> memberi skor per subtes + jarak ke ambang, dan <a href=\"/kalkulator-nilai\">kalkulator nilai</a> untuk hitung cepat manual."),
    ],
    faqs=[("Berapa skor SKD yang dianggap lulus?",
           "166 dari 550 dengan syarat TWK ≥ 65 dan TIU ≥ 80 — itu ambang resmi, bukan skor kompetitif."),
          ("Kalau TWK lulus tapi TIU tidak, apakah lanjut?",
           "Tidak. Semua ambang harus terpenuhi bersamaan; satu subtes di bawah ambang = tidak lanjut ke SKB."),
          ("Berapa skor untuk formasi besar seperti Kemenkeu?",
           "Umumnya 400+ di era kompetitif — cek passing grade historis per instansi untuk angka terdekat.")],
    related='<a href="/passing-grade-cpns-2026">Passing Grade CPNS 2026</a> · <a href="/cara-menghitung-nilai-skd">Cara Menghitung Nilai SKD</a> · <a href="/cara-lulus-skd">Cara Lulus SKD</a>',
))

# 6 — Contoh soal deret angka
PAGES.append(dict(
    slug="contoh-soal-deret-angka",
    title="Contoh Soal Deret Angka TIU CPNS 2026: 5 Pola Wajib + Pembahasan",
    desc="Contoh soal deret angka TIU SKD CPNS 2026 lengkap dengan rumus pola (aritmetika, geometri, fibonacci, deret bersarang) dan pembahasan langkah demi langkah.",
    h1sub="Contoh Soal Deret Angka 2026",
    sub="Kenali 5 pola deret yang hampir selalu keluar — dengan contoh terpecahkan.",
    body=[
        ("Deret angka = pola, bukan matematika berat","Semua soal deret angka TIU hanya memakai lima pola dasar. Tugas Anda: identifikasi pola dalam 20 detik pertama. Urutan cek: <b>selisih tetap → selisih bertambah → kali/perkalian → kombinasi → deret bersarang</b>."),
        ("Pola 1 — aritmetika (+/- tetap)","3, 7, 11, 15, ... → selisih +4 → jawaban <b>19</b>. Cek paling cepat: selisih antar angka."),
        ("Pola 2 — geometri (× tetap)","2, 6, 18, 54, ... → ×3 → jawaban <b>162</b>. Ciri khas: angka meloncat jauh."),
        ("Pola 3 — selisih bertambah","2, 3, 5, 8, 12, ... → selisih 1,2,3,4 → berikutnya +5 = <b>17</b>. Selisih yang membentuk deret sendiri."),
        ("Pola 4 — fibonacci","1, 1, 2, 3, 5, 8, ... → dua angka sebelumnya dijumlah → berikutnya <b>13</b>."),
        ("Pola 5 — dua deret berselang-seling","2, 10, 4, 12, 6, ... → posisi ganjil +2 (2,4,6), posisi genap +2 (10,12) → berikutnya <b>14</b>. Beri tanda lingkaran bergantian saat mengerjakan."),
        ("Strategi ujian: deadline 45 detik","Deret angka paling menggoda untuk dihabiskan waktu. Aturan: cek 2 pola pertama, jika tidak klik — tandai ragu-ragu, lanjut, kembali nanti. Di tryout CAT kami, soal bisa ditandai <b>ragu-ragu</b> dan dikembalikan — latih ritme itu sejak sekarang di <a href=\"/latihan-tiu-deret-angka\">latihan deret angka interaktif</a>."),
    ],
    faqs=[("Pola deret angka apa yang paling sering muncul di CPNS 2026?",
           "Selisih bertambah dan deret bersarang (dua pola selang-seling) — keduanya terlihat sulit tapi mudah sekali dideteksi setelah latihan."),
          ("Bagaimana kalau tidak menemukan polanya di ujian?",
           "Tandai ragu-ragu, kerjakan soal lain, kembali dengan pikiran segar. Satu soal deret tidak layak mengorbankan 5 menit yang bisa menghasilkan 3 poin di soal lain."),
          ("Apakah deret angka termasuk kisi-kisi TIU 2026?",
           "Ya, deret angka adalah salah satu dari 10 materi inti TIU sesuai KepmenPANRB 674/2026.")],
    related='<a href="/latihan-tiu-deret-angka">Latihan Deret Angka Interaktif</a> · <a href="/contoh-soal-silogisme">Contoh Soal Silogisme</a> · <a href="/latihan-tiu">10 Materi TIU</a>',
))

for p in PAGES:
    faqs = p["faqs"]
    body_html = "\n".join(f'<div class="card"><h2>{t}</h2>\n{c if c.lstrip().startswith(("<table","<ul")) else "<p>" + c + "</p>"}</div>' for t, c in p["body"])
    out = HEAD.format(TITLE=p["title"], DESC=p["desc"], SLUG=p["slug"], JSONLD=jsonld(p["slug"], p["title"], faqs),
                      H1SUB=p["h1sub"], SUB=p["sub"], BODY=body_html, RELATED=p["related"])
    path = pathlib.Path(WEB) / f"{p['slug']}.html"
    path.write_text(out)
    print("wrote", path, len(out), "bytes")

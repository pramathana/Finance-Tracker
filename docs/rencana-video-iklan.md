# Rencana video iklan Finance Tracker (30 detik)

Status: **selesai, tahap 1 sampai 5**. Versi tegak, versi mendatar, dan sampulnya ada di `video-iklan/hasil/` (lokal, tidak diunggah).

## Ringkasan

| | |
|---|---|
| Durasi | 30 detik pas (900 frame, 30 fps) |
| Format utama | Tegak 9:16, 1080 x 1920, untuk WhatsApp, Reels, TikTok |
| Format kedua | Mendatar 16:9, 1920 x 1080, dibuat setelah versi tegak disetujui |
| Suara | Hanya efek suara (SFX). Tanpa suara orang dan tanpa musik |
| Bahasa | Indonesia |
| Penonton | Teman, keluarga, dan orang awam yang uangnya sering habis tanpa tahu ke mana |
| Satu pesan | Semua uangmu, di semua dompet, akhirnya kelihatan |
| Ajakan | Buka pramathana.github.io/Finance-Tracker |

Format tegak dipilih karena aplikasinya dipakai di HP dan tautannya dibagikan lewat chat.

## Ide besar

Latar aplikasi ini adalah satu jendela kota dengan siluet Monas, pagi dan malam. Jendela itu menjadi panggung iklannya. Video dibuka malam hari saat uang "beterbangan", lalu aplikasi merapikannya satu per satu, dan ditutup pagi hari yang tenang.

Benang merahnya **satu koin "Rp" dari logo**. Koin itu jatuh di awal, menjadi saldo, masuk ke dompet, terbagi ke kategori, lalu kembali menjadi logo di akhir.

## Cara memuat semua fitur dalam 30 detik

Kalau setiap fitur diberi waktu sama, tidak ada yang terbaca. Jadi dibagi dua:

- **Lima fitur utama** mendapat adegan sendiri, 2,5 sampai 3,5 detik.
- **Enam fitur pendukung** tampil beruntun, sekitar setengah detik per fitur, masing-masing satu ikon dan dua atau tiga kata.

| Fitur | Muncul di |
|---|---|
| Total dana dan semua dompet | Adegan 3 |
| Catat income dan outcome, ketik "25rb" | Adegan 4 |
| Pindah dana dan dana per kategori | Adegan 5 |
| Rencana | Adegan 6 |
| Grafik bulanan dan outcome per kategori | Adegan 7 |
| Mode terang dan gelap | Adegan 8 |
| Google Drive dan GitHub, offline, sembunyikan nominal, cari, ekspor Excel, urungkan | Adegan 9 |
| Bisa dipasang di HP | Adegan 10 |

## Papan cerita

Kolom "Frame" dihitung dari awal video.

| # | Waktu | Frame | Yang terlihat | Tulisan di layar | Efek utama |
|---|---|---|---|---|---|
| 1 | 0,0 - 2,5 | 0 - 74 | Malam. Lembaran nominal kecil (-25.000, -150.000, -89.000) terbang keluar layar makin cepat | **Gaji baru masuk.** lalu **Kok sudah habis?** | Angka bergerak dengan jejak blur, kamera maju pelan |
| 2 | 2,5 - 4,5 | 75 - 134 | Semua angka tersedot ke satu titik, menjadi koin "Rp". Koin jatuh, lalu uang kertas terbuka di belakangnya: logo | **Finance Tracker** | Pantulan koin, kilau satu kali |
| 3 | 4,5 - 8,0 | 135 - 239 | HP masuk dari bawah. Total dana menghitung naik ke Rp5.000.000. Tabung "Dana kamu ada di mana" terisi per warna, kartu dompet muncul berurutan | **Semua dompet, satu layar** | Zoom ke tabung, kotak gambar tangan di sekeliling tabung |
| 4 | 8,0 - 11,5 | 240 - 344 | Form outcome. Jari mengetik `25rb`, berubah jadi Rp25.000, pilih Makan & minum, pilih GoPay, tekan Simpan | **Ketik 25rb. Beres.** | Zoom ke nominal, riak sentuhan, stabilo di "25rb" |
| 5 | 11,5 - 15,0 | 345 - 449 | Pindah dana Rp300.000 dari Mandiri (Gaji) ke Flip (Bensin). Koin meluncur dari kartu Mandiri ke Flip, lalu batang Bensin terisi | **Bagi uang sesuai tujuan** | Koin meluncur dari kartu Mandiri ke kartu Flip, batang terisi |
| 6 | 15,0 - 17,5 | 450 - 524 | Kartu rencana "Kos Januari" bergaris putus-putus. Tekan Simpan, garisnya menjadi utuh dan total outcome ikut naik | **Rencanakan dulu, simpan nanti** | Garis putus menjadi garis penuh |
| 7 | 17,5 - 20,5 | 525 - 614 | Grafik 6 bulan tumbuh dari bawah, lalu geser ke outcome per kategori. Kategori teratas disorot | **Kelihatan borosnya di mana** | Batang tumbuh berurutan, kotak sorot |
| 8 | 20,5 - 22,5 | 615 - 674 | Cahaya pagi menyapu dari kanan. Seluruh dunia video berubah dari malam ke pagi, bukan hanya layar HP | **Malam atau pagi, tetap nyaman** | Cahaya menyapu layar (light leak) |
| 9 | 22,5 - 26,0 | 675 - 779 | Enam ketukan cepat, HP tetap di tengah, isinya berganti | Lihat rincian di bawah | Potongan tegas mengikuti ketukan |
| 10 | 26,0 - 30,0 | 780 - 899 | Pagi yang tenang. HP mengecil menjadi ikon aplikasi di layar utama HP, lalu logo dan alamat | **Uangmu, akhirnya kelihatan.** Lalu **pramathana.github.io/Finance-Tracker** dan **Buka di browser, pasang di HP** | Gerak melambat, diam 2 detik terakhir |

Jumlah frame: 75 + 60 + 105 + 105 + 105 + 75 + 90 + 60 + 105 + 120 = **900**.

### Rincian adegan 9

17 frame per ketukan (sekitar 0,57 detik), ditambah 3 frame jeda sebelum adegan 10.

| Ketukan | Frame | Tulisan | Gambar |
|---|---|---|---|
| 1 | 675 - 691 | **Simpan di Google Drive** (kecil: atau GitHub) | Panel Sinkron data, tanda centang |
| 2 | 692 - 708 | **Jalan tanpa internet** | Ikon sinyal dicoret, catatan tetap tersimpan |
| 3 | 709 - 725 | **Sembunyikan nominal** | Rp4.075.000 menjadi Rp•••••• |
| 4 | 726 - 742 | **Cari cepat** | Ketik "kopi", daftar tersaring |
| 5 | 743 - 759 | **Ekspor ke Excel** | Tombol ekspor, baris tabel muncul |
| 6 | 760 - 776 | **Salah? Urungkan** | Notifikasi "Urungkan" ditekan |

## Rancangan suara

Aturannya: setiap suara menandai satu kejadian di layar. Tidak ada suara tanpa sebab. Tidak ada efek meme, karena temanya uang dan harus terasa bisa dipercaya.

| Frame | Kejadian | Suara |
|---|---|---|
| 2 | Gaji masuk | denting pelan |
| 14 - 69 | Empat belas pengeluaran terbang, makin rapat | whip, makin keras |
| 75 | Semua angka tersedot | desir membesar |
| 92, 95 | Koin mendarat, uang kertas terbuka | koin, kertas |
| 135 | HP masuk | whoosh |
| 154 - 191, 193 | Total menghitung naik, lalu berhenti | tik makin cepat, denting |
| 199, 413, 581 | Kotak kuning digambar di adegan 3, 5, dan 7 | goresan spidol |
| 240, 254 - 269 | Lembar isian naik, ketik 2, 5, r, b | whoosh, empat ketikan |
| 288, 305, 317, 320 | Pilih kategori, dompet, Simpan, tersimpan | klik, klik, klik, denting |
| 371, 393 | Koin meluncur, masuk Flip | whoosh, koin |
| 484, 487, 493 - 504 | Simpan ditekan, rencana tersimpan, total naik | klik, sakelar, tik |
| 531 - 556 | Enam pasang batang grafik tumbuh | enam nada naik |
| 567, 609 | Panel kategori keluar dari HP, lalu kembali | whoosh |
| 627 | Ganti tema | sakelar, desir lembut |
| 675 - 776 | Enam ketukan | jepret di awal tiap ketukan, lalu bunyi kejadiannya |
| 782, 793, 838 | HP mengecil, menjadi ikon, logo penutup | whoosh, denting lembut, koin bergema |

Daftar lengkapnya (87 bunyi) ada di `remotion/src/suara.tsx`, dan waktunya dibaca dari `waktu.ts` yang juga dipakai gambarnya. Klik, whoosh, whip, kertas, sakelar, dan jepret berlisensi CC0. Sisanya dibuat sendiri dengan `alat/buat-suara.py`. "Ding" bawaan Remotion tidak dipakai, karena halamannya menyebut suara itu tidak dirilis dengan lisensi bebas. Sumber dan lisensinya dicatat di `CREDITS.md`.

Hasil akhirnya terukur -16,2 LUFS dengan puncak -1,6 dB, sama di kedua format (disetel dengan `alat/master.sh`). Videonya juga harus tetap dimengerti **tanpa suara**, karena banyak orang menonton dengan suara mati.

## Gaya visual

- **Warna** diambil dari aplikasinya: malam cokelat hangat dan biru senja, pagi lavender dan krem. Toska untuk income, oranye untuk outcome. Emas koin hanya untuk koin dan sorotan.
- **Huruf:** Plus Jakarta Sans, sama dengan aplikasinya, dimuat dari berkas lokal.
- **Ukuran tulisan (lebar 1080):** judul minimal 84 px, pendukung minimal 44 px. Satu adegan paling banyak lima kata utama.
- **Area aman:** 80 px dari sisi kiri dan kanan, 160 px dari atas, 320 px dari bawah. Bagian bawah dikosongkan karena tertutup tombol Reels dan TikTok.
- **Susunan tetap:** tulisan di atas, HP besar di bawahnya dan terpotong tepi bawah. HP utuh membuat tulisan aplikasinya terlalu kecil untuk dibaca. Mata tidak perlu mencari-cari.
- **Sorotan:** satu per adegan, yaitu stabilo, lingkaran, atau kotak gambar tangan.
- **Gerakan:** pegas untuk benda yang masuk, melambat di akhir untuk kamera. Tidak ada kilatan lebih dari 3 kali per detik.

## Data contoh

**Data asli tidak dipakai sama sekali.** Rekaman memakai browser terpisah dengan data buatan, dan tidak menyambung ke GitHub maupun Google Drive.

| Dompet | Awal | Setelah adegan 4 | Setelah adegan 5 | Setelah adegan 6 |
|---|---|---|---|---|
| Mandiri | 2.400.000 | 2.400.000 | 2.100.000 | 2.100.000 |
| BCA | 1.750.000 | 1.750.000 | 1.750.000 | 850.000 |
| Flip | 350.000 | 350.000 | 650.000 | 650.000 |
| DANA | 180.000 | 180.000 | 180.000 | 180.000 |
| GoPay | 120.000 | 95.000 | 95.000 | 95.000 |
| Tunai | 200.000 | 200.000 | 200.000 | 200.000 |
| **Total** | **5.000.000** | **4.975.000** | **4.975.000** | **4.075.000** |

- Adegan 4: kopi Rp25.000 dari GoPay. Adegan 5: Rp300.000 dari Mandiri ke Flip. Adegan 6: Kos Januari Rp900.000 dari BCA. Adegan 7 sampai 10 memakai total Rp4.075.000.
- Kategori teratas bulan Desember adalah Makan & minum, bukan Kos, supaya cocok dengan "Kelihatan borosnya di mana".
- Nama pengguna: "Rani". Email di panel Google Drive: `rani@contoh.id`.
- Riwayat 6 bulan dibuat wajar, supaya grafiknya naik turun.
- Angka di layar dibaca dari aplikasinya, bukan diketik ulang di video, jadi hitungannya selalu cocok antar adegan.
- Tanggal dikunci di 23 Desember 2026 malam untuk adegan gelap, dan pagi berikutnya untuk adegan terang, supaya sapaan di layar cocok dengan ceritanya.

## Cara membuatnya

### Pengambilan gambar (aturan dari /video-demo)

- Memakai hasil build yang dikunci, bukan mode pengembangan.
- Semua permintaan ke luar ditiru, jam dikunci, dan tidak ada akun asli.
- Setiap gambar diperiksa satu per satu sebelum dipakai.
- **Yang diambil gambar diam beresolusi tinggi**, bukan rekaman layar. Setiap interaksi terdiri dari 3 sampai 6 keadaan, misalnya kosong, "2", "25", "25rb", tersimpan. Gerakannya dibuat di Remotion.

Alasannya: video tegak ini sering memperbesar bagian kecil layar HP. Rekaman layar akan pecah saat diperbesar, sedangkan gambar dari layar 390 x 844 yang diambil 4 kali lipat (1560 x 3376) tetap tajam. Mesin bawaan `/video-demo` hanya mengambil gambar 2 kali lipat, jadi pengambilannya memakai alat uji Chrome yang sudah terbukti jalan di proyek ini.

Dua aturan `/video-demo` sengaja tidak diikuti: larangan kartu pembuka dan larangan teks di layar. Keduanya dibuat untuk tutorial bernarasi, sedangkan ini iklan tanpa suara orang.

### Penyusunan (Remotion)

- Setiap adegan menjadi komponen dan komposisi sendiri, supaya bisa diubah terpisah di Remotion Studio.
- Adegan ditempel langsung dengan `Sequence`, tanpa efek transisi. Sambungannya halus karena HP di akhir satu adegan berada di posisi yang sama dengan awal adegan berikutnya.
- Semua gerakan memakai `useCurrentFrame()` dan `interpolate()`. Transisi CSS tidak dipakai, karena tidak ikut terender dengan benar.
- Paket tambahan: `@remotion/rough-notation` (stabilo, kotak, lingkaran) dan `@remotion/media`. Cahaya pagi dibuat dari gradien biasa, tanpa WebGL.
- Angka dan batang yang bergerak dibuka dari gambar asli di atas versi kosongnya, bukan digambar ulang.

### Versi mendatar

Memakai adegan yang sama, tanpa kode terpisah. Judul pindah ke kolom kiri, sedangkan HP dan semua yang menempel padanya menjadi satu "panggung" di sisi kanan. Pembuka, logo, dan kartu penutup disusun ulang di tengah.

### Susunan folder

```
video-iklan/               lokal saja, dikecualikan dari git
├── alat/                  pengambil gambar dan data contoh Rani
├── aplikasi/              hasil build yang dikunci untuk pengambilan gambar
├── remotion/
│   ├── public/            gambar layar, latar, huruf, logo, SFX
│   └── src/
│       ├── Root.tsx
│       ├── adegan/        01-hook.tsx sampai 10-penutup.tsx
│       ├── bagian/        HP, Koin, Judul, Sentuhan, Latar
│       └── waktu.ts       durasi tiap adegan, satu sumber
├── papan-cerita/          hasil tahap 2
├── hasil/                 video MP4
└── CREDITS.md             sumber dan lisensi suara
```

## Tahapan dan titik persetujuan

Setiap tahap berhenti untuk dilihat dulu, supaya perubahan besar terjadi selagi masih murah.

| Tahap | Hasil | Kamu memutuskan |
|---|---|---|
| 1. Ambil gambar | Semua layar yang dipakai | Datanya wajar? Ada fitur yang kurang? |
| 2. Papan cerita diam | 10 gambar, satu per adegan, lengkap dengan tulisannya | Kalimat dan susunannya |
| 3. Satu adegan jadi | Adegan 4 bergerak lengkap dengan suara | Gaya gerak, kecepatan, suara |
| 4. Semua adegan | Video 30 detik kualitas ringan | Alur dan ritme |
| 5. Hasil akhir | MP4 tegak, lalu versi mendatar | Siap dibagikan |

Adegan 4 dipilih sebagai contoh karena memuat hampir semua unsur: mengetik, sentuhan, zoom, sorotan, dan tiga jenis suara.

## Hasil akhir

| Berkas | Untuk |
|---|---|
| `finance-tracker-9x16.mp4` | WhatsApp, Reels, TikTok |
| `finance-tracker-16x9.mp4` | YouTube, presentasi, README |
| `sampul-9x16.png` | Gambar sampul |

H.264, 30 fps, suara AAC 48 kHz, target di bawah 20 MB.

## Daftar periksa sebelum dianggap selesai

- [x] Durasi tepat 30,0 detik (900 frame).
- [x] Semua fitur di tabel "Cara memuat semua fitur" benar-benar terlihat.
- [x] Setiap tulisan utama tampil minimal 1,2 detik. Pengecualian: enam ketukan di adegan 9.
- [x] Tidak ada tulisan terpotong atau masuk area tombol Reels dan TikTok.
- [ ] Dimengerti tanpa suara, dan tetap enak didengar dengan suara. (Waktu dan kerasnya sudah diukur. Enak tidaknya perlu didengar langsung.)
- [x] Angka antar adegan cocok dengan tabel data contoh.
- [x] Tidak ada nama, email, saldo asli, token, atau nama repo pribadi di frame mana pun.
- [x] Alamat di penutup terbaca di layar HP kecil dan benar saat dibuka.
- [x] Semua yang diklaim memang ada di aplikasinya.
- [x] Tulisan "Finance Tracker" di adegan 2 sudah muncul paling lambat di frame 98.
- [x] Lisensi setiap suara tercatat.

## Risiko

| Risiko | Penanganan |
|---|---|
| Terlalu padat, penonton tidak menangkap apa-apa | Kalau tahap 2 terasa sesak, adegan 9 dikurangi dari enam menjadi empat ketukan |
| Terasa sepi karena tanpa musik | Diputuskan di tahap 3 setelah mendengar satu adegan. Musik instrumental bisa ditambahkan tanpa mengubah gambar |
| Nama bank dan dompet digital muncul di iklan | Hanya tulisan seperti di aplikasinya, tanpa logo dan tanpa kesan kerja sama. Kalau iklannya untuk keperluan komersial, sebaiknya diganti nama umum |
| Gagal memasang paket di laptop ini | npm pernah bermasalah dengan folder AppData di dalam aplikasi Claude. Cache dipindah ke drive D, atau memakai `bun` |
| Lisensi Remotion | Gratis untuk perorangan dan tim kecil. Ketentuan terbarunya dicek lagi sebelum dipakai secara komersial |

## Yang perlu kamu putuskan

Kalau tidak ada perubahan, yang dipakai adalah kolom kedua.

| Pertanyaan | Bawaan rencana ini |
|---|---|
| Format | Tegak 9:16 dulu, lalu mendatar |
| Kalimat pembuka | "Gaji baru masuk. Kok sudah habis?" |
| Kalimat penutup | "Uangmu, akhirnya kelihatan." |
| Musik | Tidak ada, hanya SFX |
| Nama dompet | Nama asli seperti di aplikasi, tanpa logo |
| Folder video | Disimpan lokal, tidak diunggah ke GitHub |

# Rencana gambar iklan Finance Tracker (vertikal, 3D)

Status: **selesai, tahap 1 sampai 3**. Ketiga gambarnya ada di `video-iklan/gambar/hasil/` (lokal, tidak diunggah).

## Ringkasan

| | |
|---|---|
| Hasil | Satu gambar iklan tegak, 9:16 |
| Gaya | 3D seperti foto produk: HP, kaca, dan koin emas dengan cahaya studio |
| Penonton | Teman, keluarga, dan orang awam yang uangnya sering habis tanpa tahu ke mana |
| Satu pesan | Semua uangmu, di semua dompet, akhirnya kelihatan |
| Judul | **Uangmu, akhirnya kelihatan.** |
| Ajakan | pramathana.github.io/Finance-Tracker |

Sampul video yang sudah ada menunjukkan **masalahnya** ("Kok sudah habis?") dan tidak menampilkan aplikasinya. Gambar ini menunjukkan **solusinya**, dan aplikasinya menjadi bintang utama. Keduanya bisa dipasang berurutan.

## Skill yang cocok

| Skill | Dipakai? | Alasan |
|---|---|---|
| `threejs-materials`, `threejs-lighting`, `threejs-postprocessing` | **Ya, utama** | Membuat benda 3D sungguhan: kaca, logam, bayangan, pantulan. Layar HP bisa diisi tangkapan layar asli |
| `ad-creative` | **Ya** | Menentukan sudut pesan, judul, dan ajakan |
| `canvas-design` | Tidak | Diarahkan untuk karya seni abstrak dengan pesan tersembunyi. Iklan harus langsung dimengerti |
| `image-generation`, `imagen`, `image-studio` | Tidak | Gambar AI berisiko mengubah angka dan tulisan di layar aplikasi |
| `3d-web-experience` | Tidak | Untuk halaman 3D interaktif, sedangkan ini gambar diam |

## Konsep: "Keluar dari layar"

Sebuah HP melayang di depan jendela kota malam hari, latar yang sama dengan aplikasinya. Di layarnya terbuka dashboard asli. Tabung warna-warni **"Dana kamu ada di mana"** keluar dari layar dan menjadi **tabung kaca 3D besar**. Isinya enam warna, satu untuk tiap dompet. Beberapa koin emas "Rp" dari logo melayang di sekitarnya.

Kenapa tabung itu yang ditonjolkan:

- Bentuknya khas aplikasi ini dan langsung menjelaskan manfaatnya: semua dompet dalam satu tempat.
- Tulisan kecil di layar HP sulit dibaca di gambar iklan. Tabung besar tetap terbaca sekilas.
- Kaca berwarna yang terkena cahaya terlihat paling "3D" dibanding kartu atau grafik.

### Konsep lain yang dipertimbangkan

- **Meja mini:** ruangan kecil dilihat dari atas menyamping, dengan HP, celengan, dan tumpukan koin. Lucu, tapi mirip iklan aplikasi keuangan lain dan aplikasinya jadi kecil.
- **Dari kacau ke rapi:** nominal oranye beterbangan di atas, lalu masuk ke HP dan menjadi rapi. Ceritanya kuat, tapi terlalu ramai untuk satu gambar dan mengulang sampul video.

## Tata letak

Ukuran dihitung dari kanvas 1080 x 1920. Posisi HP dan tabung masih perkiraan, karena kemiringan akan menggesernya. Angka pastinya dikunci di draf kasar.

```
+--------------------------------+  0
|      langit malam, kosong      |
|                                |
|- - - - batas potong 4:5 - - - -|  285
|            Uangmu,             |  300 - 560
|      akhirnya kelihatan.       |
|   Semua dompet, satu layar.    |
|        ________________        |  620
|  (Rp) |                |       |
|       |  Rp5.000.000   |       |
|       |                |  (Rp) |
| (=====48%=====|===35%===|=|=|=)|  910 - 1025  tabung kaca 3D
|       | Mandiri    BCA |       |
|       | Flip      DANA |       |
| (Rp)  | GoPay    Tunai |       |
|- - - -|- - memudar - - |- - - -|  1420
|    [logo] Finance Tracker      |  1450 - 1590
|    pramathana.github.io/...    |
|- - - - batas potong 4:5 - - - -|  1635
|   gelap, kosong (area tombol)  |
+--------------------------------+  1920
```

Urutan mata: judul, tabung kaca, total dana di layar, lalu logo dan alamat.

- **HP:** lebar sekitar 500 px, supaya baris dompet ketiga selesai sebelum logo, miring ringan (menoleh 12 sampai 15 derajat, rebah sekitar 5 derajat). Lebih dari itu, tulisan di layar mulai sulit dibaca. Bagian bawah HP memudar ke gelap di belakang logo.
- **Tabung:** lebar sekitar 900 px, lebih lebar dari HP, sejajar dengan tempat aslinya di layar. Boleh menutupi tombol, tapi tidak boleh menutupi total dana atau nama dompet.
- **Koin:** lima sampai tujuh buah dengan ukuran dan ketajaman berbeda. Satu koin dekat kamera dibuat blur supaya terasa dalam. Tidak ada koin di belakang tulisan.
- **Batas potong:** semua isi penting berada di 285 sampai 1600 px. Dengan begitu gambar yang sama bisa dipotong menjadi 4:5 untuk feed, dan tidak tertutup tombol Reels atau TikTok.

## Tulisan

| Bagian | Isi | Ukuran |
|---|---|---|
| Judul baris 1 | Uangmu, | sekitar 150 px |
| Judul baris 2 | akhirnya kelihatan. | sekitar 96 px |
| Pendukung | Semua dompet, satu layar. | 48 px |
| Nama | Finance Tracker, dengan logo | 60 px |
| Alamat | pramathana.github.io/Finance-Tracker | 44 px |

Hurufnya Plus Jakarta Sans, sama dengan aplikasinya. Semua baris sudah diukur muat di lebar 920 px. Tulisan ini ditempel datar di atas gambar 3D, supaya tajam.

Cadangan judul: "Semua dompet, satu layar." atau "Tahu ke mana uangmu pergi."

Tidak dipakai: lencana App Store atau Play Store (ini aplikasi web), jumlah pengguna, dan klaim yang tidak ada di aplikasinya.

## Gaya 3D

| Benda | Bahan |
|---|---|
| HP | Bingkai logam gelap dengan tepi membulat, tanpa merek. Layar mengilap tipis, pantulannya tidak menutupi angka |
| Tabung | Kaca bening tebal, ujung membulat. Isinya enam ruas berwarna yang sedikit bercahaya |
| Koin | Emas dengan tepi timbul dan huruf "Rp" menonjol, bentuknya dari logo |
| Uang kertas (opsional, 1 atau 2 lembar) | Hijau dari logo, bukan gambar rupiah asli |
| Latar | Jendela kota dengan Monas dari aplikasi, blur, dengan titik lampu |

**Cahaya:** cahaya utama hangat dari kiri atas (lampu ruangan), cahaya biru senja dari kanan belakang untuk membentuk tepi benda, dan pantulan warna tabung ke layar HP. Bayangannya lembut.

**Warna ruas tabung**, diambil dari mode malam aplikasinya:

| Dompet | Mandiri | BCA | Flip | DANA | GoPay | Tunai |
|---|---|---|---|---|---|---|
| Warna | `#d28e05` | `#338ced` | `#e76624` | `#00a888` | `#9887ef` | `#0aac23` |
| Saldo | 2.400.000 | 1.750.000 | 350.000 | 180.000 | 120.000 | 200.000 |
| Porsi | 48% | 35% | 7% | 4% | 2% | 4% |

Lebar tiap ruas mengikuti cara aplikasinya menggambar. Hanya 48% dan 35% yang diberi angka, sama seperti di layar.

## Data di layar

Memakai data contoh "Rani" dari video, total **Rp5.000.000**. **Data asli tidak dipakai.** Bahannya sudah ada:

- `03-dashboard.png`: dashboard malam lengkap, 1560 x 3376.
- `03-kosong.png`: layar yang sama dengan tabung kosong. Bagian tabungnya dipakai, supaya isi tabung terlihat benar-benar keluar dari layar.

## Cara membuatnya

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **1. Three.js (dipilih)** | 3D sungguhan, tampilan aplikasi tetap asli, mudah diubah, gratis | Perlu disetel beberapa kali supaya cahayanya bagus |
| 2. Gambar AI | Cepat, bisa sangat realistis | Angka dan tulisan rawan salah, sulit diubah sebagian, tangkapan layar harus dikirim ke layanan luar |
| 3. 3D tiruan dengan CSS | Paling sederhana | Kaca dan koinnya kurang meyakinkan |

Langkahnya:

1. Susun adegan 3D di satu halaman: HP, tabung, koin, dan cahaya.
2. Ambil gambarnya dengan Chrome di laptop ini, 2 kali ukuran akhir, lalu diperkecil supaya tepinya halus.
3. Tempel judul, logo, dan alamat.

Catatan teknis:

- Alat pengambil gambar milik video menjalankan Chrome dengan kartu grafis dimatikan, jadi untuk 3D perlu pengaturan sendiri.
- `three-gpu-pathtracer` membuat cahaya dan kaca lebih realistis, tapi tidak dipakai dan tidak diuji. Render biasa Three.js sudah memberi kaca dan emas yang cukup meyakinkan.
- Warna layar HP dikecualikan dari pengaturan cahaya kamera, supaya sama dengan aplikasinya.
- Paket dipasang di folder iklan saja, bukan di aplikasinya.

Semua berkas kerja disimpan di `video-iklan/gambar/`, yang sudah dikecualikan dari git.

## Tahapan

| Tahap | Hasil | Kamu memutuskan |
|---|---|---|
| 1. Draf kasar | Susunan benda dan tulisan, cahaya sederhana | Posisi, kemiringan HP, judul |
| 2. Bahan dan cahaya | Kaca, emas, bayangan, dan latar lengkap | Suasana dan warna |
| 3. Hasil akhir | Gambar siap pakai | Siap dibagikan |

## Hasil akhir

| Berkas | Ukuran | Untuk |
|---|---|---|
| `iklan-3d-9x16.png` | 1080 x 1920 | Story, status WhatsApp, TikTok |
| `iklan-3d-9x16-besar.png` | 2160 x 3840 | Cetak atau layar besar |
| `iklan-3d-4x5.png` | 1080 x 1350 | Feed Instagram, disusun ulang dari adegan yang sama. Potongan langsung memangkas huruf "U" di judul |

## Daftar periksa sebelum dianggap selesai

- [x] Judul terbaca saat gambar diperkecil sampai lebar 270 px.
- [x] Rp5.000.000 di layar HP terbaca di ukuran 1080 x 1920.
- [x] Keenam dompet dan saldonya terlihat utuh di atas logo.
- [x] Angka dan porsi di tabung 3D cocok dengan layar HP.
- [x] Tidak ada tulisan yang tertutup koin, tabung, atau tombol aplikasi.
- [x] Versi 4:5 tetap utuh: judul, tabung, logo, dan alamat.
- [x] Tidak ada data asli, logo bank, atau merek HP.
- [x] Alamatnya benar saat dibuka.

## Risiko

| Risiko | Penanganan |
|---|---|
| Hasil 3D terlihat seperti plastik murahan | Cahaya dan bahan mendapat tahap sendiri (tahap 2) |
| Terlalu ramai | Koin dikurangi dulu, lalu uang kertas dibuang |
| Nama bank muncul di layar | Hanya tulisan seperti di aplikasinya, tanpa logo. Untuk iklan komersial, sebaiknya diganti nama umum |

## Yang bisa kamu ubah

Kalau tidak ada perubahan, yang dipakai adalah kolom kedua.

| Pertanyaan | Bawaan rencana ini |
|---|---|
| Konsep | "Keluar dari layar" |
| Judul | "Uangmu, akhirnya kelihatan." |
| Suasana | Malam, supaya kaca dan emasnya menyala. Pilihan lain: pagi yang cerah |
| Nama dompet | Nama asli seperti di aplikasi, tanpa logo |
| Uang kertas | Tidak ada dulu, ditambahkan kalau terasa kosong |

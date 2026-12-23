# Finance Tracker

Pencatat income dan outcome, lengkap dengan posisi dana di tiap rekening.

**Buka langsung: https://pramathana.github.io/Finance-Tracker/**

- [Pasang di HP](#pasang-di-hp)
- [Sambungkan ke GitHub](#sambungkan-ke-github)
- [Kalau ada masalah](#kalau-ada-masalah)
- [Aturan hitungan](#aturan-hitungan)
- [Menjalankan di laptop sendiri](#menjalankan-di-laptop-sendiri)
- [Mengembangkan](#mengembangkan)

## Pasang di HP

1. Buka https://pramathana.github.io/Finance-Tracker/ di browser HP.
2. **Android (Chrome):** buka Setting, lalu ketuk **Pasang**.
   **iPhone (Safari):** ketuk **Bagikan**, lalu **Tambah ke Layar Utama**.
3. Buka aplikasinya dari layar utama.

Setelah pernah dibuka sekali, aplikasi tetap jalan tanpa internet.

## Sambungkan ke GitHub

Tanpa sinkron, catatan hanya tersimpan di browser yang kamu pakai. Dengan sinkron, catatan disimpan juga di repo GitHub milikmu dan sama di semua perangkat.

### 1. Siapkan repo private untuk data

Sudah punya repo private? Pakai saja, lalu lanjut ke langkah 2. Kalau belum:

1. Buka https://github.com/new.
2. Isi **Repository name**, misalnya `data-keuangan`.
3. Pilih **Private**.
4. Klik **Create repository**.

> Jangan pakai repo publik, termasuk repo kode aplikasi ini. Aplikasi menolaknya, karena catatan keuanganmu akan terbaca semua orang.

Foldernya tidak perlu dibuat. Aplikasi membuatnya sendiri saat pertama kali sinkron.

### 2. Buat token

Token adalah kunci supaya aplikasi boleh membaca dan menulis ke repo itu saja.

1. Buka https://github.com/settings/personal-access-tokens/new.
2. **Token name:** bebas, misalnya `finance laptop`.
3. **Expiration:** pilih masa berlaku. Setelah habis, kamu perlu membuat token baru.
4. **Repository access:** pilih **Only select repositories**, lalu pilih repo datamu.
5. **Permissions:** di tab **Repositories**, klik **+ Add permissions**, cari `Contents`, lalu centang.
6. Di baris **Contents**, ubah **Read-only** menjadi **Read and write**.
7. Klik **Generate token**, lalu salin. Token hanya ditampilkan sekali.

Izin yang benar terlihat seperti ini:

| Izin | Akses |
|---|---|
| Contents | Read and write |
| Metadata | Read-only (ditambahkan otomatis oleh GitHub) |

> Perlakukan token seperti kata sandi. Jangan dikirim lewat chat dan jangan disimpan di dalam repo.

### 3. Hubungkan di aplikasi

Buka **Setting > Sinkron GitHub**, lalu isi:

| Kolom | Isi |
|---|---|
| Repo | `namamu/data-keuangan`, atau tempel tautan reponya |
| Folder di repo | `finance-tracker` (sudah terisi). Kosongkan kalau tidak mau pakai folder |
| Token | token dari langkah 2 |

Klik **Hubungkan**. Kalau berhasil, muncul tulisan "Terakhir sinkron…" dan isi repomu menjadi:

```
data-keuangan/
└── finance-tracker/
    └── finance-tracker.json
```

File lain di repo itu tidak disentuh. Jangan mengubah `finance-tracker.json` dengan tangan.

### 4. Hubungkan perangkat lain

Ulangi langkah 3 di HP atau laptop lain. **Repo dan foldernya harus sama persis**, termasuk huruf besar kecilnya. Kalau berbeda, datanya terpisah.

Sebaiknya buat token sendiri untuk tiap perangkat. Kalau HP hilang, cukup hapus token HP di https://github.com/settings/personal-access-tokens tanpa mengganggu perangkat lain.

Di iPhone, pasang dulu aplikasinya ke Layar Utama, lalu hubungkan dari aplikasi yang sudah terpasang.

### Cara kerjanya

- **Otomatis.** Data disinkronkan sekitar 4 detik setelah ada perubahan, saat aplikasi dibuka atau ditinggalkan, dan saat internet kembali.
- **Tidak saling menimpa.** Data digabung per catatan. Kalau catatan yang sama diubah di dua perangkat, perubahan terakhir yang dipakai. Penghapusan ikut tersinkron.
- **Ada riwayatnya.** Setiap perubahan menjadi commit di repo datamu.
- **Token tetap di perangkat.** Token tidak ikut ke repo maupun ke file cadangan.

### Pindah folder

1. Di **Setting > Sinkron GitHub**, klik **Putuskan**. Data di perangkat tetap ada.
2. Hubungkan lagi dengan nama folder yang baru. Data ditulis ke folder itu.
3. Lakukan hal yang sama di semua perangkat.
4. Setelah semuanya pindah, file lama di repo boleh dihapus.

## Kalau ada masalah

| Pesan | Penyebab dan solusinya |
|---|---|
| Token ditolak GitHub | Token salah salin atau kedaluwarsa. Buat token baru, klik **Putuskan**, lalu hubungkan lagi. |
| Token tidak punya izin menulis | **Contents** masih Read-only. Ubah menjadi **Read and write** di pengaturan token. |
| Repo tidak ditemukan | Nama repo salah, atau repo itu belum dipilih di **Repository access** milik token. |
| Repo ini publik | Di repo itu, buka Settings > General > Change visibility, lalu pilih Private. |
| Tidak bisa menghubungi GitHub | Internet sedang putus. Catatan tetap aman dan dikirim lagi secara otomatis. |
| Terlalu sering menghubungi GitHub | Tunggu beberapa menit, lalu klik **Sinkronkan sekarang**. |
| Data HP dan laptop berbeda | Cek repo dan folder di kedua perangkat. Tulisannya harus sama persis. |

Sebelum mencoba hal yang berisiko, unduh dulu salinannya lewat **Setting > Data > Unduh cadangan**.

## Aturan hitungan

- Saldo rekening = saldo awal + income - outcome - dana keluar + dana masuk.
- Pindah dana antar rekening bukan income atau outcome. Biaya adminnya dicatat sebagai outcome "Biaya admin".
- Mengubah "Saldo sekarang" di rekening hanya menggeser saldo awal, tidak membuat transaksi.
- Rekening dan kategori yang dihapus tetap terbaca di transaksi lama.

## Menjalankan di laptop sendiri

Butuh [Node.js](https://nodejs.org). Klik dua kali `Buka Finance Tracker.bat`, lalu aplikasi terbuka di http://localhost:5860.

Data di alamat ini terpisah dari versi online. Untuk menyamakannya, hubungkan keduanya ke repo dan folder yang sama.

## Mengembangkan

| Perintah | Guna |
|---|---|
| `npm run dev` | Mode pengembangan (port 5861, datanya terpisah) |
| `npm test` | Tes logika data |
| `npm run build` | Memperbarui `dist` yang dipakai peluncur |

- `src/lib`: logika murni (nominal, saldo, gabung data, cadangan, GitHub) dan tesnya
- `src/store.ts`, `src/sync.ts`: penyimpanan dan sinkron otomatis
- `src/ui`: tampilan
- `tools/scene.html`: sumber gambar latar pagi dan malam

Setiap push ke `main` dites, dibangun, lalu diterbitkan ke cabang `gh-pages` (`.github/workflows/pages.yml`). Repo ini hanya berisi kode, tanpa catatan keuangan.

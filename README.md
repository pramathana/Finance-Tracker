# Finance Tracker

Pencatat income dan outcome, lengkap dengan posisi dana di tiap rekening.

**Buka langsung: https://pramathana.github.io/Finance-Tracker/**

## Membuka di laptop

Klik dua kali `Buka Finance Tracker.bat`. Aplikasi terbuka di http://localhost:5860.

Data tersimpan di browser yang dipakai membukanya. Pakai browser yang sama setiap kali, atau nyalakan sinkron GitHub di Setting.

## Di HP

Setiap ada perubahan di cabang `main`, aplikasi dites, dibangun, lalu diterbitkan ke cabang `gh-pages` (`.github/workflows/pages.yml`). Yang terunggah hanya kode; catatan keuangan tidak pernah masuk repo ini.

1. Buka https://pramathana.github.io/Finance-Tracker/ di HP.
2. Android: Setting > Pasang. iPhone: buka di Safari, Bagikan > Tambah ke Layar Utama.
3. Isi Sinkron GitHub dengan repo data dan token yang sama seperti di laptop.

Setelah pernah dibuka sekali, aplikasi jalan tanpa internet. Catatan dikirim saat online lagi.

## Aturan hitungan

- Saldo rekening = saldo awal + income - outcome - dana keluar + dana masuk.
- Pindah dana antar rekening bukan income atau outcome. Biaya adminnya dicatat sebagai outcome "Biaya admin".
- Mengubah "Saldo sekarang" di rekening hanya menggeser saldo awal, tidak membuat transaksi.
- Rekening dan kategori yang dihapus tetap terbaca di transaksi lama.

## Sinkron GitHub

Data disimpan sebagai `finance-tracker.json` di repo private. Setiap sinkron: ambil isi repo, gabungkan per catatan (yang terakhir diubah menang, penghapusan ikut terbawa), lalu kirim. Token hanya tersimpan di browser. Repo publik ditolak.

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

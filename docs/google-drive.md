# Mengaktifkan pilihan Google Drive

Panduan ini untuk pemilik aplikasi, dan cukup dilakukan sekali. Teman dan keluarga tidak perlu melakukannya; mereka hanya menekan **Sambungkan Google Drive**.

Hasil akhirnya adalah satu **Client ID**, yaitu tanda pengenal aplikasi ini di Google. Client ID bukan rahasia.

## 1. Buat proyek

1. Buka https://console.cloud.google.com/projectcreate dan masuk dengan akun Google-mu.
2. Isi **Project name** dengan `Finance Tracker`, lalu klik **Create**.
3. Pastikan proyek itu yang terpilih di bagian atas halaman.

## 2. Aktifkan Google Drive API

Buka https://console.cloud.google.com/apis/library/drive.googleapis.com, lalu klik **Enable**.

## 3. Isi identitas aplikasi

1. Buka https://console.cloud.google.com/auth/overview, lalu klik **Get started**.
2. **App name:** `Finance Tracker`.
3. **User support email:** pilih emailmu. Alamat ini terlihat oleh orang yang masuk.
4. **Audience:** pilih **External**. Jangan pilih Personal, karena hanya bisa dipakai akunmu sendiri dan tidak bisa diubah lagi.
5. Isi email kontak, setujui ketentuannya, lalu klik **Create**.

Setelah itu buka menu **Branding** dan isi:

| Kolom | Isi |
|---|---|
| Application home page | `https://pramathana.github.io/Finance-Tracker/` |
| Privacy policy link | `https://pramathana.github.io/Finance-Tracker/privasi.html` |
| Authorized domains | `pramathana.github.io` |

Logo boleh dikosongkan.

## 4. Pilih izin

1. Buka menu **Data Access**, lalu klik **Add or remove scopes**.
2. Cari dan centang `https://www.googleapis.com/auth/drive.file`. Hanya itu.
3. Klik **Update**, lalu **Save**.

Izin ini tergolong non-sensitif: aplikasi hanya bisa membuka file yang dibuatnya sendiri.

## 5. Terbitkan

Buka menu **Audience**, lalu klik **Publish app** sampai statusnya **In production**.

Jangan dibiarkan **Testing**. Dalam status itu hanya orang yang didaftarkan satu per satu yang bisa masuk, dan izinnya hangus setiap 7 hari.

## 6. Buat Client ID

1. Buka menu **Clients**, lalu klik **Create client**.
2. **Application type:** **Web application**.
3. **Authorized JavaScript origins:** `https://pramathana.github.io`
4. **Authorized redirect URIs:** `https://pramathana.github.io/Finance-Tracker/`. Garis miring di akhir wajib ada.
5. Klik **Create**, lalu salin **Client ID** yang berakhiran `.apps.googleusercontent.com`.

Kalau Google juga menampilkan **Client secret** atau menawarkan unduhan JSON, abaikan. Aplikasi ini tidak memakainya. Jangan dibagikan dan jangan ditaruh di repo.

## 7. Pasang di aplikasi

Isi `CLIENT_ID` di `src/config.ts`, lalu push ke `main`. Pilihan Google Drive langsung muncul di Setting setelah situsnya terbit.

Pilihan itu hanya tampil di alamat yang terdaftar. Untuk memakainya juga di alamat lain, misalnya `http://localhost:5860`, tambahkan alamat itu di langkah 6 dan di `REGISTERED_ORIGINS` pada `src/config.ts`.

## Kalau ada masalah

| Pesan dari Google | Solusinya |
|---|---|
| `redirect_uri_mismatch` | Alamat di langkah 6 tidak sama persis. Cek huruf besar kecil dan garis miring di akhir. |
| `access_denied` atau "app is being tested" | Status masih Testing. Ulangi langkah 5. |
| `invalid_client` | Client ID salah salin. |
| Drive API belum diaktifkan | Ulangi langkah 2, lalu tunggu beberapa menit. |

Perubahan di Google Cloud kadang baru berlaku setelah beberapa menit.

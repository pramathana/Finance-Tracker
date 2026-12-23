/**
 * Client ID OAuth dari Google Cloud. Ini bukan rahasia dan memang terlihat publik; yang membatasi pemakaiannya
 * adalah daftar alamat di Google Cloud. Client secret tidak dipakai dan tidak boleh masuk ke repo.
 * Cara membuatnya: docs/google-drive.md
 */
const CLIENT_ID = '140533743638-j72b2q7tamr14uh7a3456nd3v0v0ic72.apps.googleusercontent.com'

/** Alamat yang terdaftar di Google Cloud. Di alamat lain Google pasti menolak, jadi pilihannya disembunyikan. */
const REGISTERED_ORIGINS = ['https://pramathana.github.io']

/** Kosong = pilihan Google Drive tidak ditampilkan. */
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || (REGISTERED_ORIGINS.includes(location.origin) ? CLIENT_ID : '')

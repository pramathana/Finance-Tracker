// Membuat aplikasi tetap terbuka tanpa internet. Daftar file dan versinya diisi saat build (lihat vite.config.ts).
const FILES = self.__FILES__
const PREFIX = 'finance-tracker-'
const CACHE = PREFIX + self.__VERSION__

self.addEventListener('install', (e) => {
  // cache: 'reload' supaya versi baru tidak terisi dari cache HTTP yang lama.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  // Alamat github.io dipakai bersama proyek lain, jadi hanya cache milik aplikasi ini yang dibersihkan.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})

/** Halaman: ambil yang terbaru, tapi jangan menunggu lama kalau sinyal jelek. */
async function page(request) {
  // Halaman lain (privasi.html) punya salinannya sendiri; selebihnya selalu index.html.
  const cached = (await caches.match(request, { cacheName: CACHE, ignoreSearch: true })) ?? (await caches.match('./index.html', { cacheName: CACHE }))
  const fresh = fetch(request).then((r) => (r.ok || !cached ? r : cached))
  if (!cached) return fresh
  const slow = new Promise((resolve) => setTimeout(resolve, 2500, cached))
  return Promise.race([fresh.catch(() => cached), slow])
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  // Permintaan ke GitHub dan Google (sinkron) tidak pernah disentuh atau disimpan.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') e.respondWith(page(request))
  else e.respondWith(caches.match(request, { cacheName: CACHE, ignoreSearch: true }).then((r) => r ?? fetch(request)))
})

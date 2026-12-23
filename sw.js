// Membuat aplikasi tetap terbuka tanpa internet. Daftar file dan versinya diisi saat build (lihat vite.config.ts).
const FILES = ["./apple-touch-icon.png","./assets/bg-day-DJjhf4Kf.webp","./assets/bg-night-DSWA93PF.webp","./assets/index-CYewhzg3.css","./assets/index-Dv1nL55g.js","./assets/plus-jakarta-sans-cyrillic-ext-wght-normal-lLTsRRxN.woff2","./assets/plus-jakarta-sans-latin-ext-wght-normal-DmpS2jIq.woff2","./assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","./assets/plus-jakarta-sans-vietnamese-wght-normal-qRpaaN48.woff2","./icon-192.png","./icon-512.png","./icon-maskable.png","./icon.svg","./index.html","./manifest.webmanifest","./privasi.html"]
const PREFIX = 'finance-tracker-'
const CACHE = PREFIX + "bf9bc5afb85d"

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

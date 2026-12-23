import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Hanya kode milik aplikasi yang boleh jalan, dan data hanya boleh dikirim ke GitHub atau Google Drive.
 * Penting karena token sinkron tersimpan di browser. Skrip tema di index.html diizinkan lewat hash-nya.
 */
function csp(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
        const policy = [
          "default-src 'self'", `script-src 'self' ${hashes.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
          "connect-src 'self' https://api.github.com https://www.googleapis.com", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
        ].join('; ')
        return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="referrer" content="no-referrer" />`)
      },
    },
  }
}

/** Menulis dist/sw.js berisi daftar semua file hasil build. Versinya berubah hanya kalau isinya berubah. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => join(f.parentPath, f.name).replace(/\\/g, '/').replace(/^dist\//, ''))
        .sort()
      const template = readFileSync('src/sw.js', 'utf8')
      const hash = createHash('sha256').update(template)
      for (const f of files) hash.update(f).update(readFileSync(join('dist', f)))
      writeFileSync('dist/sw.js', template
        .replace('self.__FILES__', JSON.stringify(files.map((f) => `./${f}`)))
        .replace('self.__VERSION__', JSON.stringify(hash.digest('hex').slice(0, 12))))
    },
  }
}

// Port dikunci: data tersimpan per alamat, jadi alamat tidak boleh berubah-ubah.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 }, // font kecil jangan disisipkan sebagai data:, supaya CSP tetap ketat
  plugins: [react(), csp(), offline()],
  server: { port: 5861, strictPort: true },
  preview: { port: 5860, strictPort: true },
})

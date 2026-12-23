import { Component, type ReactNode } from 'react'
import { downloadBackup } from './download'

/** Kalau tampilan gagal digambar, data tetap bisa diselamatkan. Tanpa ini layar hanya menjadi kosong. */
export class CrashGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="crash">
        <div className="panel glass stack">
          <h1>Halaman ini gagal ditampilkan</h1>
          <p>Datamu masih tersimpan di perangkat ini. Muat ulang halamannya. Kalau tetap gagal, unduh cadangan dulu supaya datanya aman.</p>
          <div className="row">
            <button type="button" className="btn solid" onClick={() => { location.hash = ''; location.reload() }}>Muat ulang</button>
            <button type="button" className="btn soft" onClick={downloadBackup}>Unduh cadangan</button>
          </div>
        </div>
      </div>
    )
  }
}

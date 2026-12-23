import '@fontsource-variable/plus-jakarta-sans/wght.css'
import { createRoot } from 'react-dom/client'
import { startInstall } from './install'
import './styles.css'
import { startAutoSync } from './sync'
import { App } from './ui/App'
import { CrashGuard } from './ui/CrashGuard'

startInstall()
startAutoSync()
createRoot(document.getElementById('root')!).render(<CrashGuard><App /></CrashGuard>)

import { todayISO } from '../lib/dates'
import { dataStore } from '../store'

export function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const downloadBackup = () =>
  download(`finance-tracker-${todayISO()}.json`, JSON.stringify(dataStore.get(), null, 2), 'application/json')

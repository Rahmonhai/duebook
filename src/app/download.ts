import { dayKey } from '../lib/dates'

/** Saves text as a JSON file named with today's date. */
export function downloadJson(name: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}-${dayKey(new Date())}.json`
  link.click()
  // Some browsers start the download after this call returns.
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 10_000)
}

import { emptyData, type AppData } from './model'
import { parseAppJson } from './validate'

/** Also used by the theme script in index.html. */
export const STORAGE_KEY = 'duebook:data'

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type LoadResult =
  | { kind: 'ready'; data: AppData }
  /** Something is stored, but this version cannot use it. `raw` is kept exactly as found. */
  | { kind: 'unreadable'; raw: string; errors: string[] }
  /** The browser refuses access to storage, for example because site data is blocked. */
  | { kind: 'unavailable'; data: AppData }

export function loadData(storage: KeyValueStorage): LoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { kind: 'unavailable', data: emptyData() }
  }
  if (raw === null) return { kind: 'ready', data: emptyData() }
  const parsed = parseAppJson(raw)
  return parsed.ok ? { kind: 'ready', data: parsed.data } : { kind: 'unreadable', raw, errors: parsed.errors }
}

/** Returns false when the browser refuses the write, for example because storage is full. */
export function saveData(storage: KeyValueStorage, data: AppData): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function clearData(storage: KeyValueStorage): boolean {
  try {
    storage.removeItem(STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export function toExportJson(data: AppData, now: Date): string {
  return JSON.stringify({ app: 'duebook', exportedAt: now.toISOString(), ...data }, null, 2)
}

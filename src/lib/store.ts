import { emptyData, type AppData, type Assessment, type Subject } from './model'
import { clearData, loadData, saveData, type KeyValueStorage } from './storage'

export type AppState =
  | { kind: 'ready'; data: AppData; saved: boolean }
  | { kind: 'unreadable'; raw: string; errors: string[] }

export interface Store {
  getState: () => AppState
  subscribe: (listener: () => void) => () => void
  /** Reads storage again, for example after another tab has changed it. */
  reload: () => void
  /** Keeps the change on screen even when it cannot be saved, and marks the state as unsaved. */
  update: (change: (data: AppData) => AppData) => void
  /** Swaps in a whole data set only if it can be saved. Otherwise nothing changes. */
  replace: (data: AppData) => boolean
  /** Removes everything stored and starts again. */
  reset: () => boolean
}

export function createStore(storage: KeyValueStorage): Store {
  const read = (): AppState => {
    const loaded = loadData(storage)
    if (loaded.kind === 'unreadable') return loaded
    return { kind: 'ready', data: loaded.data, saved: loaded.kind === 'ready' }
  }
  let state = read()
  const listeners = new Set<() => void>()
  const set = (next: AppState) => {
    state = next
    listeners.forEach((listener) => {
      listener()
    })
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    reload: () => {
      set(read())
    },
    update: (change) => {
      if (state.kind !== 'ready') return
      const data = change(state.data)
      set({ kind: 'ready', data, saved: saveData(storage, data) })
    },
    replace: (data) => {
      if (!saveData(storage, data)) return false
      set({ kind: 'ready', data, saved: true })
      return true
    },
    reset: () => {
      if (!clearData(storage)) return false
      set({ kind: 'ready', data: emptyData(), saved: true })
      return true
    },
  }
}

function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((existing) => existing.id === item.id)
    ? items.map((existing) => (existing.id === item.id ? item : existing))
    : [...items, item]
}

export const withSubject = (subject: Subject) => (data: AppData): AppData => ({
  ...data,
  subjects: upsert(data.subjects, subject),
})

/** Deleting a subject deletes its assessments too. */
export const withoutSubject = (id: string) => (data: AppData): AppData => ({
  ...data,
  subjects: data.subjects.filter((subject) => subject.id !== id),
  assessments: data.assessments.filter((assessment) => assessment.subjectId !== id),
})

/** Ignores an assessment whose subject has gone, for example because another tab deleted it. */
export const withAssessment = (assessment: Assessment) => (data: AppData): AppData =>
  data.subjects.some((subject) => subject.id === assessment.subjectId)
    ? { ...data, assessments: upsert(data.assessments, assessment) }
    : data

export const withoutAssessment = (id: string) => (data: AppData): AppData => ({
  ...data,
  assessments: data.assessments.filter((assessment) => assessment.id !== id),
})

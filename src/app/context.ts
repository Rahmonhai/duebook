import { createContext, use, useSyncExternalStore } from 'react'
import type { AppData, Assessment, Status, Subject } from '../lib/model'
import { createStore, type AppState, type Store } from '../lib/store'
import type { Confirmation } from '../ui/Dialog'

/** Touches localStorage only inside each call, because merely reading the property can throw. */
export const browserStore = createStore({
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => {
    window.localStorage.setItem(key, value)
  },
  removeItem: (key) => {
    window.localStorage.removeItem(key)
  },
})

export const StoreContext = createContext<Store>(browserStore)

export function useStore(): Store {
  return use(StoreContext)
}

export function useAppState(): AppState {
  const store = useStore()
  return useSyncExternalStore(store.subscribe, store.getState, store.getState)
}

/** For pages, which are only shown while the data is readable. */
export function useAppData(): AppData {
  const state = useAppState()
  if (state.kind !== 'ready') throw new Error('Pages must not be shown while stored data is unreadable.')
  return state.data
}

/** The current time, refreshed often enough to keep countdowns and overdue items right. */
export const NowContext = createContext<Date>(new Date())

export function useNow(): Date {
  return use(NowContext)
}

export interface AssessmentRequest {
  /** Leave out to add a new assessment. */
  assessment?: Assessment
  /** Preselected subject for a new assessment. */
  subjectId?: string
  /** Opens the form with this status already chosen. */
  status?: Status
}

export interface Editor {
  editSubject: (subject?: Subject) => void
  editAssessment: (request?: AssessmentRequest) => void
  confirm: (confirmation: Confirmation) => void
}

export const EditorContext = createContext<Editor>({
  editSubject: () => undefined,
  editAssessment: () => undefined,
  confirm: () => undefined,
})

export function useEditor(): Editor {
  return use(EditorContext)
}

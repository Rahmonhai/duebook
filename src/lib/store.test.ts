import { describe, expect, it } from 'vitest'
import { makeAssessment, makeSubject } from './fixtures'
import { emptyData } from './model'
import { STORAGE_KEY, type KeyValueStorage } from './storage'
import { createStore, withAssessment, withoutSubject, withSubject } from './store'

function fakeStorage(initial?: string): KeyValueStorage & { value: string | null; full: boolean } {
  return {
    value: initial ?? null,
    full: false,
    getItem() {
      return this.value
    },
    setItem(_key, value) {
      if (this.full) throw new Error('QuotaExceededError')
      this.value = value
    },
    removeItem() {
      this.value = null
    },
  }
}

describe('store', () => {
  it('starts empty and saves changes', () => {
    const storage = fakeStorage()
    const store = createStore(storage)
    expect(store.getState()).toEqual({ kind: 'ready', data: emptyData(), saved: true })
    store.update(withSubject(makeSubject()))
    expect(createStore(storage).getState()).toMatchObject({ data: { subjects: [makeSubject()] } })
  })

  it('edits in place and deletes a subject with its assessments', () => {
    const store = createStore(fakeStorage())
    store.update(withSubject(makeSubject()))
    store.update(withSubject(makeSubject({ name: 'Renamed' })))
    store.update(withAssessment(makeAssessment()))
    expect(store.getState()).toMatchObject({ data: { subjects: [{ name: 'Renamed' }], assessments: [{ id: 'a1' }] } })
    store.update(withoutSubject('s1'))
    expect(store.getState()).toMatchObject({ data: { subjects: [], assessments: [] } })
  })

  it('keeps unreadable contents untouched until they are reset', () => {
    const storage = fakeStorage('{"version":1,"subj')
    const store = createStore(storage)
    expect(store.getState()).toMatchObject({ kind: 'unreadable', raw: '{"version":1,"subj' })
    store.update(withSubject(makeSubject()))
    expect(storage.value).toBe('{"version":1,"subj')
    expect(store.reset()).toBe(true)
    expect(store.getState()).toMatchObject({ kind: 'ready', data: emptyData() })
  })

  it('keeps existing data when a replacement cannot be saved', () => {
    const storage = fakeStorage()
    const store = createStore(storage)
    store.update(withSubject(makeSubject()))
    storage.full = true
    expect(store.replace(emptyData())).toBe(false)
    expect(store.getState()).toMatchObject({ saved: true, data: { subjects: [makeSubject()] } })
  })

  it('flags edits that could not be saved', () => {
    const storage = fakeStorage()
    const store = createStore(storage)
    storage.full = true
    store.update(withSubject(makeSubject()))
    expect(store.getState()).toMatchObject({ saved: false, data: { subjects: [makeSubject()] } })
  })

  it('still works when the browser blocks storage', () => {
    const blocked = (): never => {
      throw new Error('SecurityError')
    }
    const store = createStore({ getItem: blocked, setItem: blocked, removeItem: blocked })
    expect(store.getState()).toMatchObject({ kind: 'ready', saved: false })
  })

  it('never stores an assessment without its subject', () => {
    const store = createStore(fakeStorage())
    store.update(withAssessment(makeAssessment()))
    expect(store.getState()).toMatchObject({ data: { assessments: [] } })
  })

  it('uses a stable storage key', () => {
    expect(STORAGE_KEY).toBe('duebook:data')
  })
})

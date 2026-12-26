import { describe, expect, it } from 'vitest'
import { parseHash, toHash } from './router'

describe('router', () => {
  it.each(['dashboard', 'subjects', 'assessments', 'calendar', 'settings'] as const)('round-trips %s', (page) => {
    expect(parseHash(toHash({ page }))).toEqual({ page })
  })

  it('reads a subject id', () => {
    expect(parseHash(toHash({ page: 'subject', id: 'abc' }))).toEqual({ page: 'subject', id: 'abc' })
  })

  it('treats an empty hash as the dashboard and anything unknown as not found', () => {
    expect(parseHash('')).toEqual({ page: 'dashboard' })
    expect(parseHash('#/nope')).toEqual({ page: 'not-found' })
    expect(parseHash('#/subjects/a/b')).toEqual({ page: 'not-found' })
  })
})

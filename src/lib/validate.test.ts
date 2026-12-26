import { describe, expect, it } from 'vitest'
import { makeAssessment, makeSubject } from './fixtures'
import { emptyData } from './model'
import { createSampleData } from './sampleData'
import { toExportJson } from './storage'
import { gradeBandProblem, migrate, parseAppData, parseAppJson } from './validate'

const valid = { ...emptyData(), subjects: [makeSubject()], assessments: [makeAssessment()] }

function errorsFor(input: unknown): string {
  const result = parseAppData(input)
  return result.ok ? '' : result.errors.join('\n')
}

describe('parseAppJson', () => {
  it('round-trips an export', () => {
    const data = createSampleData(new Date(2027, 2, 10, 12))
    expect(parseAppJson(toExportJson(data, new Date()))).toEqual({ ok: true, data })
  })

  it('accepts a byte order mark', () => {
    expect(parseAppJson(`\uFEFF${JSON.stringify(valid)}`).ok).toBe(true)
  })

  it.each(['', '{"version": 1, "subjects": [', 'code,name\nTEST1000,Test'])('rejects malformed text %j', (text) => {
    const result = parseAppJson(text)
    expect(result.ok ? [] : result.errors).toEqual([expect.stringContaining('not valid JSON')])
  })
})

describe('parseAppData', () => {
  it('rejects JSON that is not Duebook data', () => {
    expect(errorsFor([])).toContain('does not contain Duebook data')
    expect(errorsFor({ hello: 'world' })).toContain('no valid version number')
  })

  it('rejects data from a newer version', () => {
    expect(errorsFor({ ...valid, version: 99 })).toContain('newer version')
  })

  it('reports every problem at once', () => {
    const errors = errorsFor({
      ...valid,
      subjects: [{ ...makeSubject(), colour: 'neon', targetMark: 120 }],
      assessments: [{ ...makeAssessment(), title: ' ', due: '2027-02-30T10:00', weight: '20' }],
    })
    for (const text of ['"colour"', '"targetMark"', 'empty "title"', '"due"', '"weight"']) expect(errors).toContain(text)
  })

  it.each([
    ['missing lists', { version: 1, settings: emptyData().settings }, 'no "subjects" list'],
    ['missing settings', { ...valid, settings: undefined }, 'no "settings"'],
    ['an entry that is not an object', { ...valid, subjects: [null, makeSubject()] }, 'is not an object'],
    ['an orphaned assessment', { ...valid, subjects: [] }, 'not in the file'],
    ['duplicate ids', { ...valid, subjects: [makeSubject(), makeSubject()] }, 'more than once'],
    ['a graded item without a mark', { ...valid, assessments: [makeAssessment({ status: 'graded' })] }, '"markReceived"'],
    ['a mark above the marks available', { ...valid, assessments: [makeAssessment({ status: 'graded', markReceived: 21, marksAvailable: 20 })] }, 'from 0 to 20'],
    ['a mark on an ungraded item', { ...valid, assessments: [makeAssessment({ markReceived: 5 })] }, 'not "graded"'],
    ['zero marks available', { ...valid, assessments: [makeAssessment({ marksAvailable: 0 })] }, 'more than 0'],
    ['a script link', { ...valid, assessments: [makeAssessment({ link: 'javascript:alert(1)' })] }, 'not a web address'],
  ])('rejects %s', (_name, input, message) => {
    expect(errorsFor(input)).toContain(message)
  })
})

describe('gradeBandProblem', () => {
  it('accepts descending bands that end at 0', () => {
    expect(gradeBandProblem([{ label: 'Pass', min: 50 }, { label: 'Fail', min: 0 }])).toBeNull()
  })

  it.each([
    [[], 'at least one'],
    [[{ label: 'A', min: 50 }], 'start at 0'],
    [[{ label: 'A', min: 50 }, { label: 'a', min: 0 }], 'different name'],
    [[{ label: 'A', min: 50 }, { label: 'B', min: 60 }, { label: 'C', min: 0 }], 'highest to lowest'],
    [[{ label: 'A', min: 101 }, { label: 'B', min: 0 }], 'between 0 and 100'],
  ])('rejects unusable bands %#', (bands, message) => {
    expect(gradeBandProblem(bands)).toContain(message)
  })
})

describe('migrate', () => {
  it('runs each step in order', () => {
    const steps = { 1: (data: object) => ({ ...data, a: 1 }), 2: (data: object) => ({ ...data, b: 2 }) }
    expect(migrate({ version: 1 }, steps, 3)).toEqual({ ok: true, data: { version: 3, a: 1, b: 2 } })
  })

  it('explains a missing step', () => {
    expect(migrate({ version: 1 }, {}, 2)).toMatchObject({ ok: false })
  })
})

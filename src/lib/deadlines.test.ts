import { describe, expect, it } from 'vitest'
import { addDays, dayKey, describeDue, isValidDue, monthWeeks, parseDue } from './dates'
import { activeAssessments, isOverdue, sortDeadlines } from './deadlines'
import { makeAssessment, makeSubject } from './fixtures'
import { emptyData } from './model'

const now = new Date(2027, 2, 10, 12, 0)

describe('isOverdue', () => {
  it('starts only after the due time', () => {
    expect(isOverdue(makeAssessment({ due: '2027-03-10T11:59' }), now)).toBe(true)
    expect(isOverdue(makeAssessment({ due: '2027-03-10T12:00' }), now)).toBe(false)
    expect(isOverdue(makeAssessment({ due: '2027-03-10T12:01' }), now)).toBe(false)
  })

  it('applies to unfinished work only', () => {
    const due = '2027-03-01T09:00'
    expect(isOverdue(makeAssessment({ due, status: 'not-started' }), now)).toBe(true)
    expect(isOverdue(makeAssessment({ due, status: 'in-progress' }), now)).toBe(true)
    expect(isOverdue(makeAssessment({ due, status: 'submitted' }), now)).toBe(false)
    expect(isOverdue(makeAssessment({ due, status: 'graded', markReceived: 50 }), now)).toBe(false)
  })
})

describe('sortDeadlines', () => {
  it('splits work into overdue, the next 7 days and later, earliest first', () => {
    const items = [
      makeAssessment({ id: 'later', due: '2027-03-18T00:00' }),
      makeAssessment({ id: 'last', due: '2027-03-17T23:59' }),
      makeAssessment({ id: 'today', due: '2027-03-10T17:00' }),
      makeAssessment({ id: 'late', due: '2027-03-09T17:00' }),
      makeAssessment({ id: 'done', due: '2027-03-11T17:00', status: 'submitted' }),
    ]
    const { overdue, upcoming, later } = sortDeadlines(items, now)
    expect(overdue.map((item) => item.id)).toEqual(['late'])
    expect(upcoming.map((item) => item.id)).toEqual(['today', 'last'])
    expect(later.map((item) => item.id)).toEqual(['later'])
  })

  it('leaves out archived subjects', () => {
    const data = {
      ...emptyData(),
      subjects: [makeSubject(), makeSubject({ id: 's2', archived: true })],
      assessments: [makeAssessment(), makeAssessment({ id: 'a2', subjectId: 's2' })],
    }
    expect(activeAssessments(data).map((item) => item.id)).toEqual(['a1'])
  })
})

describe('dates', () => {
  it('reads due values as local time', () => {
    const date = parseDue('2027-03-10T17:05')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([2027, 2, 10, 17, 5])
  })

  it('accepts only real dates and times', () => {
    expect(isValidDue('2028-02-29T00:00')).toBe(true)
    for (const bad of ['2027-02-29T00:00', '2027-13-01T00:00', '2027-01-00T00:00', '2027-01-01T24:00', '2027-01-01', 'soon']) {
      expect(isValidDue(bad), bad).toBe(false)
    }
  })

  it('steps by calendar day across a daylight saving change', () => {
    // Sydney clocks go back on 4 April 2027.
    expect(dayKey(addDays(new Date(2027, 3, 3, 23, 30), 1))).toBe('2027-04-04')
    expect(dayKey(addDays(new Date(2027, 3, 4), 1))).toBe('2027-04-05')
  })

  it.each([
    ['2027-03-10T11:20', '40 minutes late'],
    ['2027-03-10T09:00', '3 hours late'],
    ['2027-03-08T12:00', '2 days late'],
    ['2027-03-10T12:00', 'due now'],
    ['2027-03-10T12:01', 'in 1 minute'],
    ['2027-03-10T17:00', 'in 5 hours'],
    ['2027-03-11T09:00', 'tomorrow'],
    ['2027-03-14T09:00', 'in 4 days'],
  ])('describes %s as "%s"', (due, text) => {
    expect(describeDue(due, now)).toBe(text)
  })

  it('builds whole weeks from Monday', () => {
    const weeks = monthWeeks(new Date(2027, 1, 15))
    expect(weeks).toHaveLength(4) // February 2027 starts on a Monday.
    expect(dayKey(weeks[0]?.[0] ?? new Date(0))).toBe('2027-02-01')
    expect(monthWeeks(new Date(2027, 4, 1))).toHaveLength(6)
  })
})

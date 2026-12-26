import { describe, expect, it } from 'vitest'
import { makeAssessment, makeSubject } from '../../lib/fixtures'
import { emptyData } from '../../lib/model'
import { filterAssessments, NO_FILTERS, type Filters, type Sort } from './filter'

const data = {
  ...emptyData(),
  subjects: [
    makeSubject({ id: 's1', code: 'ZOOL1000', name: 'Animals' }),
    makeSubject({ id: 's2', code: 'ARTS1000', name: 'Painting' }),
    makeSubject({ id: 's3', code: 'OLDS1000', archived: true }),
  ],
  assessments: [
    makeAssessment({ id: 'essay', title: 'Field essay', due: '2027-03-12T09:00', weight: 30 }),
    makeAssessment({ id: 'exam', title: 'Exam', type: 'Exam', due: '2027-06-01T09:00', weight: 50, status: 'graded', markReceived: 0 }),
    makeAssessment({ id: 'folio', subjectId: 's2', title: 'Folio', due: '2027-03-01T09:00', weight: 40, status: 'submitted' }),
    makeAssessment({ id: 'old', subjectId: 's3', title: 'Old test', due: '2026-03-01T09:00' }),
  ],
}

const ids = (filters: Partial<Filters>, sort: Sort = 'due-asc') =>
  filterAssessments(data, { ...NO_FILTERS, ...filters }, sort).map((item) => item.id)

describe('filterAssessments', () => {
  it('shows current subjects by default and archived ones on request', () => {
    expect(ids({})).toEqual(['folio', 'essay', 'exam'])
    expect(ids({ subject: 'all' })).toEqual(['old', 'folio', 'essay', 'exam'])
    expect(ids({ subject: 's3' })).toEqual(['old'])
  })

  it('matches every search word across title and subject', () => {
    expect(ids({ search: 'zool ESSAY' })).toEqual(['essay'])
    expect(ids({ search: 'painting' })).toEqual(['folio'])
    expect(ids({ search: 'nothing' })).toEqual([])
  })

  it('combines filters', () => {
    expect(ids({ status: 'submitted' })).toEqual(['folio'])
    expect(ids({ type: 'Exam', subject: 's1' })).toEqual(['exam'])
    expect(ids({ type: 'Exam', subject: 's2' })).toEqual([])
  })

  it('sorts', () => {
    expect(ids({}, 'due-desc')).toEqual(['exam', 'essay', 'folio'])
    expect(ids({}, 'weight-desc')).toEqual(['exam', 'folio', 'essay'])
    expect(ids({}, 'subject')).toEqual(['folio', 'essay', 'exam'])
    expect(ids({}, 'mark-desc')[0]).toBe('exam')
    expect(ids({}, 'status')).toEqual(['essay', 'folio', 'exam'])
  })
})

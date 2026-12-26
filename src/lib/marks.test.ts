import { describe, expect, it } from 'vitest'
import { makeAssessment, makeGraded } from './fixtures'
import { currentMark, formatMark, formatNeeded, gradeFor, summariseWeights, targetOutlook, weightsTotal100 } from './marks'
import { DEFAULT_GRADE_BANDS } from './model'

const bands = [...DEFAULT_GRADE_BANDS]

describe('currentMark', () => {
  it('is null when nothing is graded', () => {
    expect(currentMark([])).toBeNull()
    expect(currentMark([makeAssessment(), makeAssessment({ status: 'submitted' })])).toBeNull()
  })

  it('weights each graded item and ignores the rest', () => {
    // (18/20 × 10 + 60/100 × 30) ÷ 40 = 67.5%
    const items = [makeGraded(18, 10, 20), makeGraded(60, 30), makeAssessment({ weight: 60 })]
    expect(currentMark(items)).toBeCloseTo(67.5)
  })

  it('distinguishes a mark of zero from no mark', () => {
    expect(currentMark([makeGraded(0, 20)])).toBe(0)
  })

  it('is null when only zero-weight items are graded', () => {
    expect(currentMark([makeGraded(90, 0)])).toBeNull()
  })

  it('normalises when weights go over 100', () => {
    expect(currentMark([makeGraded(80, 80), makeGraded(50, 40)])).toBeCloseTo(70)
  })
})

describe('targetOutlook', () => {
  it('asks for the target itself when nothing is graded', () => {
    expect(targetOutlook([makeAssessment()], 75)).toEqual({ kind: 'needed', average: 75 })
  })

  it('averages what is still needed over the remaining weight', () => {
    // (75 − 24) ÷ 60 × 100 = 85
    const outlook = targetOutlook([makeGraded(60, 40)], 75)
    expect(outlook.kind === 'needed' && outlook.average).toBeCloseTo(85)
  })

  it('reports an unreachable target', () => {
    const outlook = targetOutlook([makeGraded(40, 70)], 75)
    expect(outlook.kind).toBe('out-of-reach')
  })

  it('treats exactly 100 as reachable', () => {
    const outlook = targetOutlook([makeGraded(50, 50)], 75)
    expect(outlook.kind).toBe('needed')
  })

  it('reports a secured target, including when nothing more is needed', () => {
    expect(targetOutlook([makeGraded(100, 60)], 50).kind).toBe('secured')
    expect(targetOutlook([makeGraded(100, 50)], 50).kind).toBe('secured')
  })

  it('gives the final result when no weight remains, despite rounding drift', () => {
    const outlook = targetOutlook([makeGraded(80, 33.3), makeGraded(80, 33.3), makeGraded(80, 33.4)], 50)
    expect(outlook.kind).toBe('final')
    expect(outlook.kind === 'final' && outlook.mark).toBeCloseTo(80)
  })

  it('gives the final result when graded weight passes 100', () => {
    expect(targetOutlook([makeGraded(50, 120)], 50)).toEqual({ kind: 'final', mark: 50 })
  })

  it('counts missing weight as remaining when weights total less than 100', () => {
    // Only 80% has been entered, but the rule measures against 100%.
    const outlook = targetOutlook([makeGraded(50, 80)], 60)
    expect(outlook.kind === 'needed' && outlook.average).toBeCloseTo(100)
  })
})

describe('weights', () => {
  it('separates graded and submitted weight', () => {
    const items = [makeGraded(50, 30), makeAssessment({ status: 'submitted', weight: 25 }), makeAssessment({ weight: 10 })]
    expect(summariseWeights(items)).toEqual({ total: 65, graded: 30, submitted: 25 })
  })

  it('checks the total against 100', () => {
    expect(weightsTotal100([makeAssessment({ weight: 60 }), makeAssessment({ weight: 40 })])).toBe(true)
    expect(weightsTotal100([33.3, 33.3, 33.4].map((weight) => makeAssessment({ weight })))).toBe(true)
    expect(weightsTotal100([makeAssessment({ weight: 90 })])).toBe(false)
    expect(weightsTotal100([makeAssessment({ weight: 110 })])).toBe(false)
  })
})

describe('grades and formatting', () => {
  it.each([
    [100, 'HD'],
    [85, 'HD'],
    [84.9, 'D'],
    [75, 'D'],
    [65, 'C'],
    [50, 'P'],
    [49.9, 'F'],
    [0, 'F'],
  ])('grades %d as %s', (mark, label) => {
    expect(gradeFor(mark, bands)).toBe(label)
  })

  it('grades the mark as displayed', () => {
    expect(formatMark(84.96)).toBe('85.0%')
    expect(gradeFor(84.96, bands)).toBe('HD')
  })

  it('rounds the needed average up', () => {
    expect(formatNeeded(71.21)).toBe('71.3%')
    expect(formatNeeded(85.00000000000001)).toBe('85.0%')
  })
})

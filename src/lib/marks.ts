import type { Assessment, GradeBand } from './model'

/** Absorbs floating-point drift, for example 33.3 + 33.3 + 33.4. */
const EPSILON = 1e-9

export interface WeightSummary {
  /** Weight of every assessment entered. */
  total: number
  graded: number
  /** Submitted but not yet graded. */
  submitted: number
}

export type TargetOutlook =
  | { kind: 'needed'; average: number }
  | { kind: 'secured' }
  | { kind: 'out-of-reach'; average: number }
  /** No weight remains. `mark` is null only when nothing with weight has been graded. */
  | { kind: 'final'; mark: number | null }

type GradedAssessment = Assessment & { markReceived: number }

export function isGraded(assessment: Assessment): assessment is GradedAssessment {
  return assessment.status === 'graded' && assessment.markReceived !== null && assessment.marksAvailable > 0
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function summariseWeights(assessments: Assessment[]): WeightSummary {
  return {
    total: sum(assessments.map((item) => item.weight)),
    graded: sum(assessments.filter(isGraded).map((item) => item.weight)),
    submitted: sum(assessments.filter((item) => item.status === 'submitted').map((item) => item.weight)),
  }
}

export function weightsTotal100(assessments: Assessment[]): boolean {
  return Math.abs(summariseWeights(assessments).total - 100) < 1e-6
}

/** Points out of 100 already banked: the sum of mark / available × weight. */
export function pointsEarned(assessments: Assessment[]): number {
  return sum(assessments.filter(isGraded).map((item) => (item.markReceived / item.marksAvailable) * item.weight))
}

/** The current mark as a percentage, or null when no weighted item has been graded. */
export function currentMark(assessments: Assessment[]): number | null {
  const { graded } = summariseWeights(assessments)
  return graded > 0 ? (pointsEarned(assessments) / graded) * 100 : null
}

export function targetOutlook(assessments: Assessment[], target: number): TargetOutlook {
  const remaining = 100 - summariseWeights(assessments).graded
  if (remaining <= EPSILON) return { kind: 'final', mark: currentMark(assessments) }

  const average = ((target - pointsEarned(assessments)) / remaining) * 100
  if (average <= EPSILON) return { kind: 'secured' }
  if (average > 100 + EPSILON) return { kind: 'out-of-reach', average }
  return { kind: 'needed', average }
}

/** Marks are graded as displayed, to one decimal place, so "85.0%" is never shown beside a D. */
export function roundMark(mark: number): number {
  return Math.round((mark + EPSILON) * 10) / 10
}

export function gradeFor(mark: number, bands: GradeBand[]): string {
  const rounded = roundMark(mark)
  const sorted = [...bands].sort((a, b) => b.min - a.min)
  return (sorted.find((band) => rounded >= band.min) ?? sorted.at(-1))?.label ?? ''
}

export function formatNumber(value: number): string {
  return String(Number(value.toFixed(2)))
}

export function formatMark(mark: number): string {
  return `${roundMark(mark).toFixed(1)}%`
}

/** Rounds up, so that reaching the displayed average always reaches the target. */
export function formatNeeded(average: number): string {
  return `${(Math.ceil((average - EPSILON) * 10) / 10).toFixed(1)}%`
}

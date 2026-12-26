import { addDays, dayKey, dueDay, parseDue } from './dates'
import type { AppData, Assessment, Subject } from './model'

/** Days after today that the dashboard looks ahead. */
export const UPCOMING_DAYS = 7

export function isDone(assessment: Assessment): boolean {
  return assessment.status === 'submitted' || assessment.status === 'graded'
}

export function isOverdue(assessment: Assessment, now: Date): boolean {
  return !isDone(assessment) && parseDue(assessment.due).getTime() < now.getTime()
}

/** Due strings are fixed-width, so text order is date order. */
export function byDue(a: Assessment, b: Assessment): number {
  return a.due.localeCompare(b.due) || a.title.localeCompare(b.title)
}

export function activeSubjects(data: AppData): Subject[] {
  return data.subjects.filter((subject) => !subject.archived).sort((a, b) => a.code.localeCompare(b.code))
}

/** Assessments of subjects that are not archived. */
export function activeAssessments(data: AppData): Assessment[] {
  const ids = new Set(activeSubjects(data).map((subject) => subject.id))
  return data.assessments.filter((assessment) => ids.has(assessment.subjectId))
}

export interface Deadlines {
  overdue: Assessment[]
  /** Unfinished work due from now to the end of the seventh day after today. */
  upcoming: Assessment[]
  /** Unfinished work due after that. */
  later: Assessment[]
}

export function sortDeadlines(assessments: Assessment[], now: Date): Deadlines {
  const lastDay = dayKey(addDays(now, UPCOMING_DAYS))
  const result: Deadlines = { overdue: [], upcoming: [], later: [] }
  for (const assessment of assessments.filter((item) => !isDone(item)).sort(byDue)) {
    if (isOverdue(assessment, now)) result.overdue.push(assessment)
    else if (dueDay(assessment.due) <= lastDay) result.upcoming.push(assessment)
    else result.later.push(assessment)
  }
  return result
}

export interface DayRun {
  day: string
  items: Assessment[]
}

/** Groups neighbours that share a due day, keeping the given order. */
export function groupByDay(assessments: Assessment[]): DayRun[] {
  const runs: DayRun[] = []
  for (const assessment of assessments) {
    const day = dueDay(assessment.due)
    const last = runs.at(-1)
    if (last?.day === day) last.items.push(assessment)
    else runs.push({ day, items: [assessment] })
  }
  return runs
}

import { byDue } from '../../lib/deadlines'
import { currentMark } from '../../lib/marks'
import { STATUSES, type AppData, type Assessment, type AssessmentType, type Status } from '../../lib/model'

export const SORTS = {
  'due-asc': 'Due date, earliest first',
  'due-desc': 'Due date, latest first',
  'weight-desc': 'Weight, highest first',
  'mark-desc': 'Mark, highest first',
  subject: 'Subject',
  title: 'Title',
  status: 'Status',
} as const
export type Sort = keyof typeof SORTS

export interface Filters {
  search: string
  /** A subject id, "current" for subjects that are not archived, or "all". */
  subject: string
  status: Status | ''
  type: AssessmentType | ''
}

export const NO_FILTERS: Filters = { search: '', subject: 'current', status: '', type: '' }

export function filterAssessments(data: AppData, filters: Filters, sort: Sort): Assessment[] {
  const subjects = new Map(data.subjects.map((subject) => [subject.id, subject]))
  const words = filters.search.toLowerCase().split(/\s+/).filter(Boolean)
  const code = (item: Assessment) => subjects.get(item.subjectId)?.code ?? ''
  // Ungraded items sort below a mark of zero.
  const mark = (item: Assessment) => currentMark([{ ...item, weight: 1 }]) ?? -1

  const compare: Record<Sort, (a: Assessment, b: Assessment) => number> = {
    'due-asc': byDue,
    'due-desc': (a, b) => byDue(b, a),
    'weight-desc': (a, b) => b.weight - a.weight,
    'mark-desc': (a, b) => mark(b) - mark(a),
    subject: (a, b) => code(a).localeCompare(code(b)),
    title: (a, b) => a.title.localeCompare(b.title),
    status: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status),
  }

  return data.assessments
    .filter((item) => {
      const subject = subjects.get(item.subjectId)
      if (filters.subject === 'current' ? subject?.archived : filters.subject !== 'all' && item.subjectId !== filters.subject) {
        return false
      }
      if (filters.status && item.status !== filters.status) return false
      if (filters.type && item.type !== filters.type) return false
      const text = `${item.title} ${item.type} ${item.notes} ${subject?.code ?? ''} ${subject?.name ?? ''}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => compare[sort](a, b) || byDue(a, b))
}

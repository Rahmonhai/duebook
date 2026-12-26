/** The version written with stored and exported data. See migrations in validate.ts. */
export const DATA_VERSION = 1

export const SUBJECT_COLOURS = ['cobalt', 'teal', 'green', 'olive', 'ochre', 'violet', 'plum', 'slate'] as const
export type SubjectColour = (typeof SUBJECT_COLOURS)[number]

export const ASSESSMENT_TYPES = [
  'Assignment',
  'Exam',
  'Quiz',
  'Lab',
  'Project',
  'Presentation',
  'Participation',
  'Other',
] as const
export type AssessmentType = (typeof ASSESSMENT_TYPES)[number]

export const STATUSES = ['not-started', 'in-progress', 'submitted', 'graded'] as const
export type Status = (typeof STATUSES)[number]

export const STATUS_LABELS: Record<Status, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  submitted: 'Submitted',
  graded: 'Graded',
}

export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

export interface Subject {
  id: string
  code: string
  name: string
  colour: SubjectColour
  creditPoints: number
  semester: string
  targetMark: number
  archived: boolean
}

export interface Assessment {
  id: string
  subjectId: string
  title: string
  type: AssessmentType
  /** Local wall-clock time as YYYY-MM-DDTHH:mm, deliberately without a time zone. */
  due: string
  weight: number
  /** Set exactly when status is "graded". */
  markReceived: number | null
  marksAvailable: number
  status: Status
  notes: string
  link: string
}

export interface GradeBand {
  label: string
  min: number
}

export interface Settings {
  theme: Theme
  /** Highest band first. The last band always starts at 0. */
  gradeBands: GradeBand[]
}

export interface AppData {
  version: typeof DATA_VERSION
  subjects: Subject[]
  assessments: Assessment[]
  settings: Settings
}

export const DEFAULT_GRADE_BANDS: readonly GradeBand[] = [
  { label: 'HD', min: 85 },
  { label: 'D', min: 75 },
  { label: 'C', min: 65 },
  { label: 'P', min: 50 },
  { label: 'F', min: 0 },
]

export function defaultSettings(): Settings {
  return { theme: 'system', gradeBands: DEFAULT_GRADE_BANDS.map((band) => ({ ...band })) }
}

export function emptyData(): AppData {
  return { version: DATA_VERSION, subjects: [], assessments: [], settings: defaultSettings() }
}

export function hasContent(data: AppData): boolean {
  return data.subjects.length > 0 || data.assessments.length > 0
}

/** crypto.randomUUID needs HTTPS, so build IDs from getRandomValues, which works everywhere. */
export function createId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

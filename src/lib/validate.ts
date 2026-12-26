import { isValidDue } from './dates'
import {
  ASSESSMENT_TYPES,
  DATA_VERSION,
  STATUSES,
  SUBJECT_COLOURS,
  THEMES,
  type AppData,
  type Assessment,
  type GradeBand,
  type Settings,
  type Subject,
} from './model'

export type ParseResult = { ok: true; data: AppData } | { ok: false; errors: string[] }

type Fields = Record<string, unknown>

/**
 * Each entry upgrades data from the version in its key to the next one. To change the
 * stored format, raise DATA_VERSION and add the step here: { 1: (data) => ({ ...data, ... }) }.
 */
export type Migrations = Record<number, (data: Fields) => Fields>
const MIGRATIONS: Migrations = {}

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Brings older data up to `target`, or explains why it cannot. */
export function migrate(
  data: Fields,
  migrations: Migrations = MIGRATIONS,
  target: number = DATA_VERSION,
): { ok: true; data: Fields } | { ok: false; error: string } {
  const version = data.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: 'It has no valid version number, so it is not Duebook data.' }
  }
  if (version > target) {
    return {
      ok: false,
      error: `It was saved by a newer version of Duebook (data version ${version}; this one reads up to ${target}).`,
    }
  }
  let current = data
  for (let step = version; step < target; step++) {
    const upgrade = migrations[step]
    if (!upgrade) return { ok: false, error: `Data version ${step} is no longer supported.` }
    current = { ...upgrade(current), version: step + 1 }
  }
  return { ok: true, data: current }
}

/** Collects every problem, so one failed import reports them all. */
class Reader {
  readonly errors: string[] = []

  fail(where: string, problem: string) {
    this.errors.push(`${where} ${problem}.`)
  }

  text(source: Fields, key: string, where: string, required = false): string {
    const value = source[key]
    if (typeof value !== 'string') this.fail(where, `needs text for "${key}"`)
    else if (required && value.trim() === '') this.fail(where, `has an empty "${key}"`)
    else return value
    return ''
  }

  number(source: Fields, key: string, where: string, min: number, max: number): number {
    const value = source[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max) return value
    this.fail(where, max === Infinity ? `needs a number of ${min} or more for "${key}"` : `needs a number from ${min} to ${max} for "${key}"`)
    return min
  }

  choice<T extends string>(source: Fields, key: string, where: string, options: readonly [T, ...T[]]): T {
    const found = options.find((option) => option === source[key])
    if (found === undefined) this.fail(where, `has an unknown "${key}". Expected one of: ${options.join(', ')}`)
    return found ?? options[0]
  }

  list(source: Fields, key: string): Fields[] {
    const value = source[key]
    if (!Array.isArray(value)) {
      this.fail('The file', `has no "${key}" list`)
      return []
    }
    return value.filter((entry, index): entry is Fields => {
      if (isFields(entry)) return true
      this.fail(`Item ${index + 1} in "${key}"`, 'is not an object')
      return false
    })
  }

  uniqueIds(items: { id: string }[], kind: string) {
    const seen = new Set<string>()
    for (const { id } of items) {
      if (id && seen.has(id)) this.fail(`${kind} id "${id}"`, 'is used more than once')
      seen.add(id)
    }
  }
}

function readSubject(reader: Reader, source: Fields, index: number): Subject {
  const where = `Subject ${index + 1}`
  if (typeof source.archived !== 'boolean') reader.fail(where, 'needs true or false for "archived"')
  return {
    id: reader.text(source, 'id', where, true),
    code: reader.text(source, 'code', where, true),
    name: reader.text(source, 'name', where, true),
    colour: reader.choice(source, 'colour', where, SUBJECT_COLOURS),
    creditPoints: reader.number(source, 'creditPoints', where, 0, Infinity),
    semester: reader.text(source, 'semester', where),
    targetMark: reader.number(source, 'targetMark', where, 0, 100),
    archived: source.archived === true,
  }
}

export function isValidLink(link: string): boolean {
  if (link === '') return true
  try {
    // Only web links: a "javascript:" address in an imported file must never become clickable.
    return ['http:', 'https:'].includes(new URL(link).protocol)
  } catch {
    return false
  }
}

function readAssessment(reader: Reader, source: Fields, index: number, subjectIds: Set<string>): Assessment {
  const where = `Assessment ${index + 1}`
  const assessment: Assessment = {
    id: reader.text(source, 'id', where, true),
    subjectId: reader.text(source, 'subjectId', where, true),
    title: reader.text(source, 'title', where, true),
    type: reader.choice(source, 'type', where, ASSESSMENT_TYPES),
    due: reader.text(source, 'due', where, true),
    weight: reader.number(source, 'weight', where, 0, 100),
    markReceived: null,
    marksAvailable: reader.number(source, 'marksAvailable', where, 0, Infinity),
    status: reader.choice(source, 'status', where, STATUSES),
    notes: reader.text(source, 'notes', where),
    link: reader.text(source, 'link', where),
  }
  if (assessment.marksAvailable === 0) reader.fail(where, 'needs "marksAvailable" to be more than 0')
  if (assessment.subjectId && !subjectIds.has(assessment.subjectId)) {
    reader.fail(where, 'belongs to a subject that is not in the file')
  }
  if (assessment.due && !isValidDue(assessment.due)) {
    reader.fail(where, 'needs a real date and time for "due", written like 2027-03-31T23:59')
  }
  if (!isValidLink(assessment.link)) reader.fail(where, 'has a "link" that is not a web address')
  if (assessment.status === 'graded') {
    assessment.markReceived = reader.number(source, 'markReceived', where, 0, assessment.marksAvailable || Infinity)
  } else if (source.markReceived !== null) {
    reader.fail(where, 'has a mark but its status is not "graded"')
  }
  return assessment
}

/** Explains what is wrong with a set of grade bands, or returns null when they are usable. */
export function gradeBandProblem(bands: GradeBand[]): string | null {
  if (bands.length === 0) return 'Add at least one grade band.'
  if (bands.some((band) => band.label.trim() === '')) return 'Give every grade band a name.'
  if (new Set(bands.map((band) => band.label.trim().toLowerCase())).size < bands.length) {
    return 'Give each grade band a different name.'
  }
  if (bands.some((band) => !Number.isFinite(band.min) || band.min < 0 || band.min > 100)) {
    return 'Each grade band must start between 0 and 100.'
  }
  if (bands.some((band, index) => index > 0 && band.min >= (bands[index - 1]?.min ?? Infinity))) {
    return 'List grade bands from highest to lowest, each starting below the one above.'
  }
  if (bands.at(-1)?.min !== 0) return 'The lowest grade band must start at 0.'
  return null
}

function readSettings(reader: Reader, source: unknown): Settings {
  const fields = isFields(source) ? source : {}
  if (!isFields(source)) reader.fail('The file', 'has no "settings"')
  else {
    const before = reader.errors.length
    const gradeBands = reader.list(fields, 'gradeBands').map((band, index) => {
      const where = `Grade band ${index + 1}`
      return { label: reader.text(band, 'label', where, true), min: reader.number(band, 'min', where, 0, 100) }
    })
    const theme = reader.choice(fields, 'theme', 'The settings entry', THEMES)
    const problem = reader.errors.length === before ? gradeBandProblem(gradeBands) : null
    if (problem) reader.errors.push(problem)
    return { theme, gradeBands }
  }
  return { theme: 'system', gradeBands: [] }
}

/** Migrates and fully checks untrusted data. Unknown fields are dropped. */
export function parseAppData(input: unknown): ParseResult {
  if (!isFields(input)) return { ok: false, errors: ['It does not contain Duebook data.'] }
  const migrated = migrate(input)
  if (!migrated.ok) return { ok: false, errors: [migrated.error] }

  const reader = new Reader()
  const subjects = reader.list(migrated.data, 'subjects').map((entry, index) => readSubject(reader, entry, index))
  const subjectIds = new Set(subjects.map((subject) => subject.id))
  const assessments = reader
    .list(migrated.data, 'assessments')
    .map((entry, index) => readAssessment(reader, entry, index, subjectIds))
  const settings = readSettings(reader, migrated.data.settings)
  reader.uniqueIds(subjects, 'Subject')
  reader.uniqueIds(assessments, 'Assessment')

  if (reader.errors.length > 0) return { ok: false, errors: reader.errors }
  return { ok: true, data: { version: DATA_VERSION, subjects, assessments, settings } }
}

export function parseAppJson(text: string): ParseResult {
  let input: unknown
  try {
    // Some editors save JSON with a byte order mark, which JSON.parse rejects.
    input = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, errors: ['It is not valid JSON. It may be damaged, cut short or a different kind of file.'] }
  }
  return parseAppData(input)
}

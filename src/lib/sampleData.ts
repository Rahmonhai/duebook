import { addDays, dayKey, toDue } from './dates'
import {
  createId,
  defaultSettings,
  DATA_VERSION,
  type AppData,
  type Assessment,
  type AssessmentType,
  type Status,
  type Subject,
} from './model'

/** An invented semester around `now`, covering overdue, upcoming, graded and out-of-reach cases. */
export function createSampleData(now: Date): AppData {
  const semester = `Semester ${now.getMonth() < 6 ? 1 : 2}, ${now.getFullYear()}`
  const subject = (fields: Pick<Subject, 'code' | 'name' | 'colour' | 'targetMark'> & Partial<Subject>): Subject => ({
    id: createId(),
    creditPoints: 6,
    semester,
    archived: false,
    ...fields,
  })
  const at = (days: number, time: string) => `${dayKey(addDays(now, days))}T${time}`
  const item = (
    owner: Subject,
    title: string,
    type: AssessmentType,
    due: string,
    weight: number,
    status: Status,
    extra: Partial<Assessment> = {},
  ): Assessment => ({
    id: createId(),
    subjectId: owner.id,
    title,
    type,
    due,
    weight,
    status,
    markReceived: null,
    marksAvailable: 100,
    notes: '',
    link: '',
    ...extra,
  })

  const data = subject({ code: 'DATA1010', name: 'Working with Data', colour: 'cobalt', targetMark: 75 })
  const psych = subject({ code: 'PSYC1020', name: 'Mind and Behaviour', colour: 'plum', targetMark: 65 })
  const env = subject({ code: 'ENVS1100', name: 'Climate and Environment', colour: 'green', targetMark: 85 })
  const writing = subject({ code: 'WRIT1005', name: 'Academic Writing', colour: 'ochre', targetMark: 70 })
  const maths = subject({
    code: 'MATH0990',
    name: 'Bridging Mathematics',
    colour: 'slate',
    targetMark: 50,
    creditPoints: 3,
    semester: 'Earlier study',
    archived: true,
  })

  return {
    version: DATA_VERSION,
    subjects: [data, psych, env, writing, maths],
    assessments: [
      item(data, 'Spreadsheet basics quiz', 'Quiz', at(-30, '17:00'), 10, 'graded', { markReceived: 18, marksAvailable: 20 }),
      item(data, 'Survey analysis', 'Assignment', at(-9, '23:59'), 25, 'graded', { markReceived: 78 }),
      item(data, 'Dashboard project', 'Project', at(2, '17:00'), 25, 'in-progress', {
        notes: 'Two charts and a one-page summary. Check the marking guide before submitting.',
      }),
      item(data, 'Final exam', 'Exam', at(24, '09:30'), 40, 'not-started', { notes: 'Two hours, open book.' }),
      item(psych, 'Memory experiment report', 'Lab', at(-20, '12:00'), 30, 'graded', { markReceived: 41, marksAvailable: 60 }),
      item(psych, 'Reading responses 1 to 4', 'Participation', at(-2, '18:00'), 10, 'in-progress'),
      item(psych, 'Weekly quiz 7', 'Quiz', toDue(new Date(now.getTime() + 5 * 3_600_000)), 5, 'not-started', { marksAvailable: 10 }),
      item(psych, 'Research essay', 'Assignment', at(12, '23:59'), 25, 'not-started'),
      item(psych, 'End of semester exam', 'Exam', at(27, '14:00'), 30, 'not-started'),
      item(env, 'Field notebook', 'Lab', at(-25, '17:00'), 40, 'graded', { markReceived: 27, marksAvailable: 40 }),
      item(env, 'Emissions case study', 'Assignment', at(-6, '23:59'), 30, 'graded', { markReceived: 72 }),
      item(env, 'Group presentation', 'Presentation', at(6, '10:00'), 30, 'not-started'),
      item(writing, 'Annotated bibliography', 'Assignment', at(-4, '23:59'), 30, 'submitted'),
      item(writing, 'Essay plan', 'Assignment', at(2, '23:59'), 10, 'not-started', { marksAvailable: 20 }),
      item(writing, 'Final essay', 'Assignment', at(19, '23:59'), 50, 'not-started'),
      item(maths, 'Final test', 'Exam', at(-170, '10:00'), 100, 'graded', { markReceived: 68 }),
    ],
    settings: defaultSettings(),
  }
}

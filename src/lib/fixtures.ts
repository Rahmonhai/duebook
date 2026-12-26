import type { Assessment, Subject } from './model'

/** Test builders. Not imported by the app. */
export function makeAssessment(fields: Partial<Assessment> = {}): Assessment {
  return {
    id: 'a1',
    subjectId: 's1',
    title: 'Essay',
    type: 'Assignment',
    due: '2027-03-10T17:00',
    weight: 20,
    markReceived: null,
    marksAvailable: 100,
    status: 'not-started',
    notes: '',
    link: '',
    ...fields,
  }
}

export function makeGraded(markReceived: number, weight: number, marksAvailable = 100): Assessment {
  return makeAssessment({ status: 'graded', markReceived, marksAvailable, weight })
}

export function makeSubject(fields: Partial<Subject> = {}): Subject {
  return {
    id: 's1',
    code: 'TEST1000',
    name: 'Test Subject',
    colour: 'teal',
    creditPoints: 6,
    semester: 'Semester 1, 2027',
    targetMark: 70,
    archived: false,
    ...fields,
  }
}

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AssessmentsPage } from '../features/assessments/AssessmentsPage'
import { CalendarPage } from '../features/calendar/CalendarPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { SubjectPage } from '../features/subjects/SubjectPage'
import { SubjectsPage } from '../features/subjects/SubjectsPage'
import { makeAssessment, makeSubject } from '../lib/fixtures'
import { emptyData, type AppData } from '../lib/model'
import { createSampleData } from '../lib/sampleData'
import { createStore } from '../lib/store'
import { NowContext, StoreContext } from './context'

const now = new Date(2027, 2, 10, 12, 0)

function render(page: React.ReactNode, data: AppData): string {
  const store = createStore({ getItem: () => JSON.stringify(data), setItem: () => undefined, removeItem: () => undefined })
  return renderToStaticMarkup(
    <StoreContext value={store}>
      <NowContext value={now}>{page}</NowContext>
    </StoreContext>,
  )
    .replace(/<[^>]+>/g, '')
    .replaceAll('&#x27;', "'")
}

describe('pages with no data', () => {
  it.each([
    ['Dashboard', <DashboardPage />, 'Add your first subject'],
    ['Subjects', <SubjectsPage />, 'Add your first subject'],
    ['Subject', <SubjectPage id="missing" />, 'Subject not found'],
    ['Assessments', <AssessmentsPage />, 'No assessments yet'],
    ['Calendar', <CalendarPage />, 'Your calendar is empty'],
    ['Settings', <SettingsPage />, 'Clear all data'],
  ])('%s guides the student', (_name, page, text) => {
    expect(render(page, emptyData())).toContain(text)
  })
})

describe('pages with sample data', () => {
  const sample = createSampleData(now)

  it('puts overdue work before upcoming work on the dashboard', () => {
    const text = render(<DashboardPage />, sample)
    expect(text).toContain('1 overdue, 4 due in the next 7 days')
    expect(text.indexOf('Reading responses 1 to 4')).toBeLessThan(text.indexOf('Weekly quiz 7'))
    expect(text).toContain('Target of 85% is out of reach')
    expect(text).toContain('Assessment weights total 90%, not 100%')
    expect(text).toContain('No marks yet')
  })

  it.each([
    ['Subjects', <SubjectsPage />, 'Archived (1)'],
    ['Subject', <SubjectPage id={sample.subjects[0]?.id ?? ''} />, 'Needs an average of'],
    ['Assessments', <AssessmentsPage />, '15 assessments (1 more in archived subjects)'],
    ['Calendar', <CalendarPage />, 'March 2027'],
    ['Settings', <SettingsPage />, 'Export data'],
  ])('%s shows it', (_name, page, text) => {
    expect(render(page, sample)).toContain(text)
  })
})

it('shows the final result once all weight is graded', () => {
  const data = {
    ...emptyData(),
    subjects: [makeSubject()],
    assessments: [makeAssessment({ status: 'graded', markReceived: 68, weight: 100 })],
  }
  expect(render(<SubjectPage id="s1" />, data)).toContain('Final result 68.0% (C)')
})

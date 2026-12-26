import { useAppData, useEditor, useNow, useStore } from '../../app/context'
import { toHash } from '../../app/router'
import { addDays, describeDue, formatFullDate, parseDue } from '../../lib/dates'
import { activeAssessments, activeSubjects, sortDeadlines } from '../../lib/deadlines'
import type { Subject } from '../../lib/model'
import { createSampleData } from '../../lib/sampleData'
import { Button } from '../../ui/Button'
import { Section } from '../../ui/Page'
import { DateBlock, DeadlineList } from '../assessments/DeadlineList'
import { SubjectBadge } from '../subjects/SubjectBadge'
import { CurrentMark, TargetLine, WeightWarning } from '../subjects/SubjectProgress'
import { WeightStrip } from '../subjects/WeightStrip'

/** A blank timetable starting today, so a new student sees what will fill it. */
function FirstVisit() {
  const now = useNow()
  const store = useStore()
  const data = useAppData()
  const { editSubject } = useEditor()
  return (
    <>
      <h1 className="condensed text-display mb-6 font-bold">See what’s due, and what you need</h1>
      <div className="border-ink border-t-2">
        <div className="border-control flex border-b">
          <DateBlock date={now} />
          <div className="bg-sheet border-rule flex-1 border-l p-4 sm:p-6">
            <h2 className="text-lead font-bold">Start with a subject</h2>
            <p className="mt-1 max-w-prose">
              Add a subject, then its assessments. Overdue work and the next 7 days will show here, with your marks beside them.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  editSubject()
                }}
              >
                Add your first subject
              </Button>
              <Button
                onClick={() => {
                  store.update(() => ({ ...createSampleData(new Date()), settings: data.settings }))
                }}
              >
                Look around with sample data
              </Button>
            </div>
          </div>
        </div>
        {[1, 2].map((days) => (
          <div key={days} aria-hidden="true" className="border-control text-ink-soft flex border-b">
            <DateBlock date={addDays(now, days)} />
            <div className="bg-sheet border-rule flex-1 border-l" />
          </div>
        ))}
      </div>
      <p className="text-ink-soft mt-4 max-w-prose">
        Everything stays in this browser on this device. You can export a backup from Settings at any time.
      </p>
    </>
  )
}

function SubjectSummary({ subject }: { subject: Subject }) {
  const assessments = useAppData().assessments.filter((item) => item.subjectId === subject.id)
  return (
    <li className="border-rule bg-sheet border-b px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <SubjectBadge subject={subject} />
          <h3 className="mt-1 font-bold break-words">
            <a href={toHash({ page: 'subject', id: subject.id })} className="decoration-control underline underline-offset-4">
              {subject.name}
            </a>
          </h3>
        </div>
        <CurrentMark assessments={assessments} />
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        <WeightStrip subject={subject} assessments={assessments} />
        <div className="text-small">
          <TargetLine subject={subject} assessments={assessments} />
        </div>
        <WeightWarning assessments={assessments} />
      </div>
    </li>
  )
}

export function DashboardPage() {
  const data = useAppData()
  const now = useNow()
  const { editAssessment } = useEditor()
  const subjects = activeSubjects(data)
  if (data.subjects.length === 0) return <FirstVisit />

  const assessments = activeAssessments(data)
  const { overdue, upcoming, later } = sortDeadlines(assessments, now)
  const next = later[0]
  const headline =
    overdue.length > 0
      ? `${overdue.length} overdue, ${upcoming.length} due in the next 7 days`
      : upcoming.length > 0
        ? `${upcoming.length} due in the next 7 days`
        : 'Nothing due in the next 7 days'

  return (
    <>
      <p className="text-ink-soft font-semibold">{formatFullDate(now)}</p>
      <h1 className="condensed text-display mb-6 font-bold">{headline}</h1>
      <div className="grid gap-x-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          {overdue.length > 0 && (
            <Section title="Overdue">
              <DeadlineList assessments={overdue} />
            </Section>
          )}
          <Section title="Next 7 days">
            {upcoming.length > 0 ? (
              <DeadlineList assessments={upcoming} />
            ) : (
              <div className="bg-sheet border-rule border-b px-4 py-5">
                {next ? (
                  <p>
                    The next deadline is <strong>{next.title}</strong>, {describeDue(next.due, now)} on{' '}
                    {formatFullDate(parseDue(next.due))}.
                  </p>
                ) : (
                  <>
                    <p>No unfinished assessments are coming up. Add the next one as soon as you know its due date.</p>
                    <Button
                      variant="primary"
                      className="mt-3"
                      onClick={() => {
                        editAssessment()
                      }}
                    >
                      Add assessment
                    </Button>
                  </>
                )}
              </div>
            )}
          </Section>
        </div>
        <Section title="Subjects">
          {subjects.length > 0 ? (
            <ul>
              {subjects.map((subject) => (
                <SubjectSummary key={subject.id} subject={subject} />
              ))}
            </ul>
          ) : (
            <p className="bg-sheet border-rule border-b px-4 py-5">
              All your subjects are archived.{' '}
              <a href={toHash({ page: 'subjects' })} className="font-semibold underline underline-offset-4">
                Restore or add one
              </a>
            </p>
          )}
        </Section>
      </div>
    </>
  )
}

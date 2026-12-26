import { useAppData, useEditor } from '../../app/context'
import { toHash } from '../../app/router'
import { activeSubjects } from '../../lib/deadlines'
import { formatNumber } from '../../lib/marks'
import type { Subject } from '../../lib/model'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { EmptyState, PageHeading } from '../../ui/Page'
import { SubjectActions } from './SubjectActions'
import { SubjectBadge } from './SubjectBadge'
import { CurrentMark, TargetLine, WeightWarning } from './SubjectProgress'
import { WeightStrip } from './WeightStrip'

function SubjectRow({ subject }: { subject: Subject }) {
  const assessments = useAppData().assessments.filter((item) => item.subjectId === subject.id)
  const points = `${formatNumber(subject.creditPoints)} credit ${subject.creditPoints === 1 ? 'point' : 'points'}`
  return (
    <li className="border-rule bg-sheet grid gap-x-8 gap-y-3 border-b px-3 py-4 md:grid-cols-[1.2fr_1fr] lg:grid-cols-[1.2fr_1fr_auto]">
      <div className="min-w-0">
        <SubjectBadge subject={subject} />
        <h2 className="text-lead mt-1 font-bold break-words">
          <a href={toHash({ page: 'subject', id: subject.id })} className="decoration-control underline underline-offset-4">
            {subject.name}
          </a>
        </h2>
        <p className="text-ink-soft text-small mt-0.5">{[subject.semester, points].filter(Boolean).join(', ')}</p>
        <div className="mt-3">
          <CurrentMark assessments={assessments} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <WeightStrip subject={subject} assessments={assessments} />
        <TargetLine subject={subject} assessments={assessments} />
        <WeightWarning assessments={assessments} />
      </div>
      <div className="md:col-span-2 lg:col-span-1">
        <SubjectActions subject={subject} />
      </div>
    </li>
  )
}

export function SubjectsPage() {
  const data = useAppData()
  const { editSubject } = useEditor()
  const active = activeSubjects(data)
  const archived = data.subjects.filter((subject) => subject.archived).sort((a, b) => a.code.localeCompare(b.code))
  const add = (
    <Button
      variant="primary"
      onClick={() => {
        editSubject()
      }}
    >
      <Icon name="plus" />
      Add subject
    </Button>
  )

  return (
    <>
      <PageHeading title="Subjects">{active.length > 0 && add}</PageHeading>
      {active.length === 0 ? (
        <EmptyState title={archived.length > 0 ? 'No current subjects' : 'Add your first subject'} actions={add}>
          <p>Each subject keeps its assessments, current mark and target together. You only need a code and a name to start.</p>
        </EmptyState>
      ) : (
        <ul className="border-ink border-t-2">
          {active.map((subject) => (
            <SubjectRow key={subject.id} subject={subject} />
          ))}
        </ul>
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="border-ink condensed text-title border-b-2 pb-1 font-bold">Archived ({archived.length})</summary>
          <ul>
            {archived.map((subject) => (
              <SubjectRow key={subject.id} subject={subject} />
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

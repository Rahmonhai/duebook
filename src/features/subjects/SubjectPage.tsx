import { useAppData, useEditor } from '../../app/context'
import { toHash } from '../../app/router'
import { byDue } from '../../lib/deadlines'
import { formatNumber, summariseWeights } from '../../lib/marks'
import { Button } from '../../ui/Button'
import { EmptyState, PageHeading, Section } from '../../ui/Page'
import { DeadlineList } from '../assessments/DeadlineList'
import { SubjectActions } from './SubjectActions'
import { SubjectBadge } from './SubjectBadge'
import { CurrentMark, TargetLine, WeightWarning } from './SubjectProgress'
import { WeightStrip } from './WeightStrip'

export function SubjectPage({ id }: { id: string }) {
  const data = useAppData()
  const { editAssessment } = useEditor()
  const subject = data.subjects.find((item) => item.id === id)

  if (!subject) {
    return (
      <>
        <PageHeading title="Subject not found" />
        <EmptyState title="This subject is not in your Duebook">
          <p>
            It may have been deleted.{' '}
            <a href={toHash({ page: 'subjects' })} className="text-ink font-semibold underline underline-offset-4">
              See all subjects
            </a>
          </p>
        </EmptyState>
      </>
    )
  }

  const assessments = data.assessments.filter((item) => item.subjectId === id).sort(byDue)
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <SubjectBadge subject={subject} large />
        {subject.archived && <span className="font-semibold">Archived</span>}
      </div>
      <PageHeading title={subject.name}>
        <SubjectActions
          subject={subject}
          onDeleted={() => {
            window.location.hash = toHash({ page: 'subjects' })
          }}
        />
      </PageHeading>
      <div className="border-ink bg-sheet mb-8 grid border-t-2 border-b md:grid-cols-[auto_1fr_1.2fr]">
        <div className="border-rule border-b p-4 md:border-r md:border-b-0 md:pr-8">
          <h2 className="mb-1 font-semibold">Current mark</h2>
          <CurrentMark assessments={assessments} />
        </div>
        <div className="border-rule border-b p-4 md:border-r md:border-b-0">
          <h2 className="mb-2 font-semibold">Weight</h2>
          <WeightStrip subject={subject} assessments={assessments} />
        </div>
        <div className="p-4">
          <h2 className="mb-1 font-semibold">Target {formatNumber(subject.targetMark)}%</h2>
          <TargetLine subject={subject} assessments={assessments} />
        </div>
      </div>
      {assessments.length === 0 ? (
        <EmptyState
          title="No assessments yet"
          actions={
            <Button
              variant="primary"
              onClick={() => {
                editAssessment({ subjectId: id })
              }}
            >
              Add assessment
            </Button>
          }
        >
          <p>Add each item from the subject outline with its due date and weight. Duebook then works out what you need.</p>
        </EmptyState>
      ) : (
        <Section
          title="Assessments"
          aside={<span className="text-ink-soft">{formatNumber(summariseWeights(assessments).total)}% total weight</span>}
        >
          <DeadlineList assessments={assessments} hideSubject />
          <div className="mt-3">
            <WeightWarning assessments={assessments} />
          </div>
        </Section>
      )}
    </>
  )
}

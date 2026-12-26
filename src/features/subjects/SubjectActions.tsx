import { useAppData, useEditor, useStore } from '../../app/context'
import type { Subject } from '../../lib/model'
import { withoutSubject, withSubject } from '../../lib/store'
import { Button } from '../../ui/Button'

export function SubjectActions({ subject, onDeleted }: { subject: Subject; onDeleted?: () => void }) {
  const store = useStore()
  const { assessments } = useAppData()
  const { editSubject, confirm } = useEditor()
  const count = assessments.filter((item) => item.subjectId === subject.id).length

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        aria-label={`Edit ${subject.code}`}
        onClick={() => {
          editSubject(subject)
        }}
      >
        Edit
      </Button>
      <Button
        aria-label={`${subject.archived ? 'Restore' : 'Archive'} ${subject.code}`}
        onClick={() => {
          store.update(withSubject({ ...subject, archived: !subject.archived }))
        }}
      >
        {subject.archived ? 'Restore' : 'Archive'}
      </Button>
      <Button
        aria-label={`Delete ${subject.code}`}
        onClick={() => {
          confirm({
            title: `Delete ${subject.code}?`,
            body: (
              <p>
                This permanently deletes {subject.name}
                {count > 0 && ` and its ${count} ${count === 1 ? 'assessment' : 'assessments'}`}. To keep the marks but hide the
                subject, archive it instead.
              </p>
            ),
            action: 'Delete subject',
            onConfirm: () => {
              store.update(withoutSubject(subject.id))
              onDeleted?.()
            },
          })
        }}
      >
        Delete
      </Button>
    </div>
  )
}

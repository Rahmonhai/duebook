import { useMemo, useState, type ReactNode } from 'react'
import { AssessmentForm } from '../features/assessments/AssessmentForm'
import { SubjectForm } from '../features/subjects/SubjectForm'
import { activeSubjects } from '../lib/deadlines'
import type { Subject } from '../lib/model'
import { ConfirmDialog, Dialog, type Confirmation } from '../ui/Dialog'
import { EditorContext, useAppData, type AssessmentRequest, type Editor } from './context'

type Open =
  | { kind: 'subject'; subject?: Subject; thenAssessment?: boolean }
  | { kind: 'assessment'; request: AssessmentRequest }
  | { kind: 'confirm'; confirmation: Confirmation }

/** Holds the one open dialog, so any page can add, edit or ask for confirmation. */
export function EditorProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null)
  const data = useAppData()
  const needsSubject = activeSubjects(data).length === 0

  const editor = useMemo<Editor>(
    () => ({
      editSubject: (subject) => {
        setOpen(subject ? { kind: 'subject', subject } : { kind: 'subject' })
      },
      editAssessment: (request = {}) => {
        // A first-time user who starts here adds a subject, then carries on to the assessment.
        setOpen(
          needsSubject && !request.assessment ? { kind: 'subject', thenAssessment: true } : { kind: 'assessment', request },
        )
      },
      confirm: (confirmation) => {
        setOpen({ kind: 'confirm', confirmation })
      },
    }),
    [needsSubject],
  )
  const close = () => {
    setOpen(null)
  }

  return (
    <EditorContext value={editor}>
      {children}
      {open?.kind === 'subject' && (
        <Dialog key="subject" title={open.subject ? 'Edit subject' : 'Add subject'} onClose={close}>
          {open.thenAssessment && <p className="mb-4">Assessments belong to a subject, so add one first.</p>}
          <SubjectForm
            subject={open.subject}
            onCancel={close}
            onSaved={(subject) => {
              setOpen(open.thenAssessment ? { kind: 'assessment', request: { subjectId: subject.id } } : null)
            }}
          />
        </Dialog>
      )}
      {open?.kind === 'assessment' && (
        <Dialog key="assessment" title={open.request.assessment ? 'Edit assessment' : 'Add assessment'} onClose={close}>
          <AssessmentForm request={open.request} onDone={close} />
        </Dialog>
      )}
      {open?.kind === 'confirm' && <ConfirmDialog key="confirm" {...open.confirmation} onClose={close} />}
    </EditorContext>
  )
}

import { useState, type FormEvent } from 'react'
import { useAppData, useEditor, useStore, type AssessmentRequest } from '../../app/context'
import { dueDay, dueTime, isValidDue } from '../../lib/dates'
import { formatNumber, summariseWeights } from '../../lib/marks'
import {
  ASSESSMENT_TYPES,
  createId,
  STATUS_LABELS,
  STATUSES,
  type Assessment,
  type AssessmentType,
  type Status,
} from '../../lib/model'
import { withAssessment, withoutAssessment } from '../../lib/store'
import { isValidLink } from '../../lib/validate'
import { Button } from '../../ui/Button'
import { focusFirstProblem, parseNumber, Problem, SelectField, TextArea, TextField } from '../../ui/Field'

type FieldName = 'title' | 'subjectId' | 'day' | 'time' | 'weight' | 'markReceived' | 'marksAvailable' | 'link'
type Errors = Partial<Record<FieldName, string>>

interface Draft {
  title: string
  subjectId: string
  type: AssessmentType
  day: string
  time: string
  weight: string
  status: Status
  markReceived: string
  marksAvailable: string
  notes: string
  link: string
}

/** Lets a student paste "example.edu/task" without typing https://. */
function normaliseLink(link: string): string {
  const text = link.trim()
  return text === '' || /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`
}

function check(draft: Draft, id: string): { errors: Errors } | { assessment: Assessment } {
  const errors: Errors = {}
  const weight = parseNumber(draft.weight)
  const marksAvailable = parseNumber(draft.marksAvailable)
  const markReceived = parseNumber(draft.markReceived)
  const due = `${draft.day}T${draft.time}`
  const link = normaliseLink(draft.link)

  if (!draft.title.trim()) errors.title = 'Enter a title.'
  if (!draft.subjectId) errors.subjectId = 'Choose a subject.'
  if (!isValidDue(`${draft.day}T00:00`)) errors.day = 'Enter a due date.'
  else if (!isValidDue(due)) errors.time = 'Enter a time.'
  if (weight === null || weight < 0 || weight > 100) errors.weight = 'Enter 0 to 100.'
  if (marksAvailable === null || marksAvailable <= 0) errors.marksAvailable = 'Enter a number above 0.'
  if (draft.status === 'graded') {
    if (markReceived === null || markReceived < 0) errors.markReceived = 'Enter the mark, or change the status.'
    else if (marksAvailable !== null && marksAvailable > 0 && markReceived > marksAvailable) {
      errors.markReceived = `Enter ${formatNumber(marksAvailable)} or less.`
    }
  }
  if (!isValidLink(link)) errors.link = 'Enter a web address, such as https://example.edu.'

  if (Object.keys(errors).length > 0 || weight === null || marksAvailable === null) return { errors }
  return {
    assessment: {
      id,
      subjectId: draft.subjectId,
      title: draft.title.trim(),
      type: draft.type,
      due,
      weight,
      status: draft.status,
      markReceived: draft.status === 'graded' ? markReceived : null,
      marksAvailable,
      notes: draft.notes.trim(),
      link,
    },
  }
}

/** The essentials come first; everything else is folded away so that adding stays quick. */
export function AssessmentForm({ request, onDone }: { request: AssessmentRequest; onDone: () => void }) {
  const { assessment } = request
  const store = useStore()
  const { confirm } = useEditor()
  const data = useAppData()
  const subjects = data.subjects
    .filter((subject) => !subject.archived || subject.id === assessment?.subjectId || subject.id === request.subjectId)
    .sort((a, b) => a.code.localeCompare(b.code))
  const [errors, setErrors] = useState<Errors>({})
  const [showDetails, setShowDetails] = useState(assessment !== undefined)
  const [draft, setDraft] = useState<Draft>(() => {
    const status = request.status ?? assessment?.status ?? 'not-started'
    // Students often enter one subject outline at a time, so start from the last subject used.
    const suggested = request.subjectId ?? data.assessments.at(-1)?.subjectId
    return {
      title: assessment?.title ?? '',
      subjectId:
        assessment?.subjectId ?? (subjects.some((subject) => subject.id === suggested) ? suggested : subjects[0]?.id) ?? '',
      type: assessment?.type ?? 'Assignment',
      day: assessment ? dueDay(assessment.due) : '',
      time: assessment ? dueTime(assessment.due) : '23:59',
      weight: assessment ? String(assessment.weight) : '',
      status,
      markReceived: status === 'graded' ? String(assessment?.markReceived ?? '') : '',
      marksAvailable: String(assessment?.marksAvailable ?? 100),
      notes: assessment?.notes ?? '',
      link: assessment?.link ?? '',
    }
  })
  const change = (fields: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...fields }))
  }

  const subject = subjects.find((item) => item.id === draft.subjectId)
  const others = data.assessments.filter((item) => item.subjectId === draft.subjectId && item.id !== assessment?.id)
  const total = summariseWeights(others).total + (parseNumber(draft.weight) ?? 0)
  const showWeightNote = parseNumber(draft.weight) !== null && subject && Math.abs(total - 100) > 1e-6
  const startAtMark = request.status === 'graded'

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = check(draft, assessment?.id ?? createId())
    if ('errors' in result) {
      setErrors(result.errors)
      if (result.errors.markReceived || result.errors.marksAvailable || result.errors.link) setShowDetails(true)
      focusFirstProblem(event.currentTarget)
      return
    }
    store.update(withAssessment(result.assessment))
    onDone()
  }

  return (
    <form noValidate onSubmit={submit} className="grid grid-cols-2 gap-4 sm:grid-cols-6">
      <TextField
        label="Title"
        className="col-span-2 sm:col-span-6"
        autoComplete="off"
        data-autofocus={startAtMark ? undefined : true}
        value={draft.title}
        error={errors.title}
        onChange={(event) => {
          change({ title: event.target.value })
        }}
      />
      <SelectField
        label="Subject"
        className="col-span-2 sm:col-span-4"
        value={draft.subjectId}
        error={errors.subjectId}
        onChange={(event) => {
          change({ subjectId: event.target.value })
        }}
      >
        {subjects.map((item) => (
          <option key={item.id} value={item.id}>
            {item.code} {item.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Type"
        className="col-span-1 sm:col-span-2"
        value={draft.type}
        onChange={(event) => {
          change({ type: ASSESSMENT_TYPES.find((type) => type === event.target.value) ?? draft.type })
        }}
      >
        {ASSESSMENT_TYPES.map((type) => (
          <option key={type}>{type}</option>
        ))}
      </SelectField>
      <TextField
        label="Weight (%)"
        className="col-span-1 sm:order-1 sm:col-span-2"
        inputMode="decimal"
        value={draft.weight}
        error={errors.weight}
        onChange={(event) => {
          change({ weight: event.target.value })
        }}
      />
      <TextField
        label="Due date"
        type="date"
        max="9999-12-31"
        className="col-span-1 sm:col-span-2"
        value={draft.day}
        error={errors.day}
        onChange={(event) => {
          change({ day: event.target.value })
        }}
      />
      <TextField
        label="Due time"
        type="time"
        className="col-span-1 sm:col-span-2"
        value={draft.time}
        error={errors.time}
        onChange={(event) => {
          change({ time: event.target.value })
        }}
      />
      <div role="status" className="col-span-2 empty:hidden sm:order-2 sm:col-span-6">
        {showWeightNote && (
          <Problem>
            {subject.code} weights will total {formatNumber(total)}%, not 100%. You can still save.
          </Problem>
        )}
      </div>
      <details
        className="border-rule col-span-2 border-t pt-3 sm:order-2 sm:col-span-6"
        open={showDetails}
        onToggle={(event) => {
          setShowDetails(event.currentTarget.open)
        }}
      >
        <summary className="font-semibold">Status, marks, notes and link</summary>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <SelectField
            label="Status"
            className="col-span-2 sm:col-span-1"
            value={draft.status}
            onChange={(event) => {
              const status = STATUSES.find((option) => option === event.target.value) ?? draft.status
              // Only graded work has a mark.
              change(status === 'graded' ? { status } : { status, markReceived: '' })
            }}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Mark received"
            inputMode="decimal"
            data-autofocus={startAtMark ? true : undefined}
            hint={draft.status === 'graded' ? undefined : 'Entering a mark sets the status to Graded.'}
            value={draft.markReceived}
            error={errors.markReceived}
            onChange={(event) => {
              const markReceived = event.target.value
              change(markReceived.trim() ? { markReceived, status: 'graded' } : { markReceived })
            }}
          />
          <TextField
            label="Marks available"
            inputMode="decimal"
            value={draft.marksAvailable}
            error={errors.marksAvailable}
            onChange={(event) => {
              change({ marksAvailable: event.target.value })
            }}
          />
          <TextArea
            label="Notes"
            className="col-span-2 sm:col-span-3"
            value={draft.notes}
            onChange={(event) => {
              change({ notes: event.target.value })
            }}
          />
          <TextField
            label="Link"
            inputMode="url"
            placeholder="https://"
            className="col-span-2 sm:col-span-3"
            value={draft.link}
            error={errors.link}
            onChange={(event) => {
              change({ link: event.target.value })
            }}
          />
        </div>
      </details>
      <div className="col-span-2 flex flex-wrap justify-end gap-2 sm:order-3 sm:col-span-6">
        {assessment && (
          <Button
            className="mr-auto"
            onClick={() => {
              confirm({
                title: 'Delete this assessment?',
                body: <p>This permanently deletes {assessment.title}, including any mark and notes.</p>,
                action: 'Delete assessment',
                onConfirm: () => {
                  store.update(withoutAssessment(assessment.id))
                },
              })
            }}
          >
            Delete
          </Button>
        )}
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary">
          {assessment ? 'Save changes' : 'Add assessment'}
        </Button>
      </div>
    </form>
  )
}

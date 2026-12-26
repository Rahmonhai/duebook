import { useEditor, useStore } from '../../app/context'
import { STATUS_LABELS, STATUSES, type Assessment } from '../../lib/model'
import { withAssessment } from '../../lib/store'
import { Icon } from '../../ui/Icon'

/** Changes status in place. Moving to or from "Graded" opens the form, because the mark changes too. */
export function StatusSelect({ assessment }: { assessment: Assessment }) {
  const store = useStore()
  const { editAssessment } = useEditor()
  return (
    <span className="relative inline-flex items-center">
      <Icon name={assessment.status} className="pointer-events-none absolute left-2 size-4" />
      <select
        aria-label={`Status of ${assessment.title}`}
        className="border-control bg-sheet text-ink rounded-control text-small min-h-11 border py-1 pr-1 pl-7 font-semibold md:min-h-8"
        value={assessment.status}
        onChange={(event) => {
          const status = STATUSES.find((option) => option === event.target.value) ?? assessment.status
          if (status === 'graded' || assessment.status === 'graded') editAssessment({ assessment, status })
          else store.update(withAssessment({ ...assessment, status }))
        }}
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
    </span>
  )
}

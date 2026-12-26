import { useAppData } from '../../app/context'
import { currentMark, formatMark, formatNeeded, formatNumber, gradeFor, summariseWeights, targetOutlook, weightsTotal100 } from '../../lib/marks'
import type { Assessment, Subject } from '../../lib/model'
import { Icon } from '../../ui/Icon'

export function CurrentMark({ assessments }: { assessments: Assessment[] }) {
  const { gradeBands } = useAppData().settings
  const mark = currentMark(assessments)
  if (mark === null) return <span className="text-ink-soft font-semibold">No marks yet</span>
  return (
    <span className="numeral text-display whitespace-nowrap">
      {formatMark(mark)} <span className="condensed text-lead font-semibold">{gradeFor(mark, gradeBands)}</span>
    </span>
  )
}

/** What it takes to reach the target, in one sentence. */
export function TargetLine({ subject, assessments }: { subject: Subject; assessments: Assessment[] }) {
  const { gradeBands } = useAppData().settings
  const outlook = targetOutlook(assessments, subject.targetMark)
  const target = `${formatNumber(subject.targetMark)}%`
  const remaining = `${formatNumber(100 - summariseWeights(assessments).graded)}%`

  switch (outlook.kind) {
    case 'needed':
      return (
        <p>
          Needs an average of <strong>{formatNeeded(outlook.average)}</strong> on the remaining {remaining} to reach {target}.
        </p>
      )
    case 'secured':
      return (
        <p className="flex items-start gap-1.5">
          <Icon name="check" className="mt-0.5 size-4" />
          <span>
            <strong>Target of {target} already secured.</strong>
          </span>
        </p>
      )
    case 'out-of-reach':
      return (
        <p className="flex items-start gap-1.5">
          <Icon name="warning" className="mt-0.5 size-4" />
          <span>
            <strong>Target of {target} is out of reach.</strong> It would take {formatNeeded(outlook.average)} on the remaining{' '}
            {remaining}.
          </span>
        </p>
      )
    case 'final':
      return outlook.mark === null ? null : (
        <p>
          <strong>
            Final result {formatMark(outlook.mark)} ({gradeFor(outlook.mark, gradeBands)}).
          </strong>{' '}
          Target was {target}.
        </p>
      )
  }
}

export function WeightWarning({ assessments }: { assessments: Assessment[] }) {
  if (assessments.length === 0 || weightsTotal100(assessments)) return null
  return (
    <p className="text-caution text-small flex items-start gap-1.5 font-semibold">
      <Icon name="warning" className="mt-px size-4" />
      <span>Assessment weights total {formatNumber(summariseWeights(assessments).total)}%, not 100%.</span>
    </p>
  )
}

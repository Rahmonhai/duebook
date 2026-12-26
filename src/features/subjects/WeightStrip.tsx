import type { CSSProperties } from 'react'
import { formatNumber, summariseWeights } from '../../lib/marks'
import type { Assessment, Subject } from '../../lib/model'
import { subjectColour } from './SubjectBadge'

const ORDER = { graded: 0, submitted: 1, 'in-progress': 2, 'not-started': 2 }

/** One segment per assessment, as wide as its weight: solid is graded, striped is submitted. */
export function WeightStrip({ subject, assessments }: { subject: Subject; assessments: Assessment[] }) {
  const { total, graded, submitted } = summariseWeights(assessments)
  const segments = assessments
    .filter((item) => item.weight > 0)
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.due.localeCompare(b.due))
  const style = {
    '--strip': `color-mix(in oklab, ${subjectColour(subject.colour)}, white var(--strip-lift))`,
  } as CSSProperties

  return (
    <div style={style}>
      <div aria-hidden="true" className="border-control bg-sheet flex h-3.5 border">
        {segments.map((item) => (
          <span
            key={item.id}
            className={`border-control ${total < 100 ? 'border-r' : 'border-r last:border-r-0'} ${item.status === 'graded' ? 'bg-(--strip)' : item.status === 'submitted' ? 'hatched' : ''}`}
            style={{ width: `${(item.weight / Math.max(100, total)) * 100}%` }}
          />
        ))}
      </div>
      <p className="text-ink-soft text-small mt-1">
        {formatNumber(graded + submitted)}% of weight completed
        {submitted > 0 && `, including ${formatNumber(submitted)}% awaiting marks`}
      </p>
    </div>
  )
}

import { useAppData, useEditor, useNow } from '../../app/context'
import { dayKey, describeDue, dueTime, formatFullDate, formatMonth, formatWeekday, parseDay } from '../../lib/dates'
import { groupByDay, isOverdue } from '../../lib/deadlines'
import { formatMark, formatNumber, isGraded } from '../../lib/marks'
import type { Assessment } from '../../lib/model'
import { Icon } from '../../ui/Icon'
import { SubjectBadge } from '../subjects/SubjectBadge'
import { StatusSelect } from './StatusSelect'

/** The date set large, as in a printed timetable. Yellow means today; red means the work is overdue. */
export function DateBlock({ date, overdue = false }: { date: Date; overdue?: boolean }) {
  const now = useNow()
  const isToday = dayKey(date) === dayKey(now)
  const tone = isToday ? 'bg-today text-on-today' : overdue ? 'text-overdue' : ''
  return (
    <div className={`w-18 shrink-0 px-2 py-2.5 sm:w-20 sm:px-3 ${tone}`}>
      <span className="sr-only">{formatFullDate(date)}</span>
      <span aria-hidden="true" className="block">
        <span className="numeral text-numeral block">{date.getDate()}</span>
        <span className="condensed text-small mt-1 block font-semibold">
          {isToday ? 'Today' : `${formatWeekday(date)} ${formatMonth(date)}`}
          {date.getFullYear() !== now.getFullYear() && <span className="block">{date.getFullYear()}</span>}
        </span>
      </span>
    </div>
  )
}

function Timing({ assessment }: { assessment: Assessment }) {
  const now = useNow()
  if (isGraded(assessment)) {
    return (
      <span>
        <strong>{formatMark((assessment.markReceived / assessment.marksAvailable) * 100)}</strong>{' '}
        <span className="text-ink-soft">
          ({formatNumber(assessment.markReceived)}/{formatNumber(assessment.marksAvailable)})
        </span>
      </span>
    )
  }
  if (assessment.status === 'submitted') return <span className="text-ink-soft">Awaiting mark</span>
  if (isOverdue(assessment, now)) {
    return (
      <span className="text-overdue flex items-start gap-1.5 font-bold">
        <Icon name="late" className="mt-0.5 size-4" />
        <span>Overdue, {describeDue(assessment.due, now)}</span>
      </span>
    )
  }
  return <span className="font-semibold">{describeDue(assessment.due, now)}</span>
}

function DeadlineRow({ assessment, hideSubject }: { assessment: Assessment; hideSubject: boolean }) {
  const now = useNow()
  const { subjects } = useAppData()
  const { editAssessment } = useEditor()
  const subject = subjects.find((item) => item.id === assessment.subjectId)
  return (
    <li
      className={`border-rule grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-b py-2.5 pr-3 pl-3 last:border-b-0 @2xl:grid-cols-[minmax(0,1fr)_10.5rem_auto] ${isOverdue(assessment, now) ? 'bg-overdue-wash' : 'bg-sheet'}`}
    >
      <div className="col-span-2 min-w-0 @2xl:col-span-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-bold">{dueTime(assessment.due)}</span>
          {!hideSubject && subject && <SubjectBadge subject={subject} />}
          {!hideSubject && subject?.archived && <span className="text-small text-ink-soft">Archived</span>}
        </div>
        <button
          type="button"
          className="text-lead decoration-control hover:decoration-ink mt-0.5 max-w-full py-0.5 text-left leading-snug font-bold break-words underline underline-offset-4"
          onClick={() => {
            editAssessment({ assessment })
          }}
        >
          <span className="sr-only">Edit </span>
          {assessment.title}
        </button>
        <p className="text-ink-soft text-small">
          {assessment.type}, {formatNumber(assessment.weight)}%
          {assessment.link && (
            <>
              {', '}
              <a
                href={assessment.link}
                target="_blank"
                rel="noreferrer"
                className="text-ink inline-flex items-center gap-1 py-0.5 font-semibold underline underline-offset-2"
              >
                Open link
                <span className="sr-only"> for {assessment.title} in a new tab</span>
                <Icon name="external" className="size-3.5" />
              </a>
            </>
          )}
        </p>
      </div>
      <Timing assessment={assessment} />
      <StatusSelect assessment={assessment} />
    </li>
  )
}

/** Assessments in the order given, with neighbours due on the same day sharing one date. */
export function DeadlineList({ assessments, hideSubject = false }: { assessments: Assessment[]; hideSubject?: boolean }) {
  const now = useNow()
  return (
    <ol className="@container">
      {groupByDay(assessments).map(({ day, items }, index) => (
        <li key={`${day}-${index}`} className="border-control flex border-b">
          <DateBlock date={parseDay(day)} overdue={items.some((item) => isOverdue(item, now))} />
          <ul className="border-rule grid min-w-0 flex-1 border-l">
            {items.map((assessment) => (
              <DeadlineRow key={assessment.id} assessment={assessment} hideSubject={hideSubject} />
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

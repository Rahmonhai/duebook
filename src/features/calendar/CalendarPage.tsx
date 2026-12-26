import { useState } from 'react'
import { useAppData, useEditor, useNow } from '../../app/context'
import { dayKey, dueDay, dueTime, formatFullDate, formatMonthYear, formatWeekday, monthWeeks } from '../../lib/dates'
import { activeAssessments, byDue, groupByDay, isDone, isOverdue } from '../../lib/deadlines'
import { STATUS_LABELS, type Assessment } from '../../lib/model'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { EmptyState, PageHeading } from '../../ui/Page'
import { DeadlineList } from '../assessments/DeadlineList'
import { SubjectBadge } from '../subjects/SubjectBadge'

function CalendarItem({ assessment }: { assessment: Assessment }) {
  const now = useNow()
  const subject = useAppData().subjects.find((item) => item.id === assessment.subjectId)
  const { editAssessment } = useEditor()
  const overdue = isOverdue(assessment, now)
  const icon = overdue ? 'late' : isDone(assessment) ? assessment.status : null
  return (
    <button
      type="button"
      className={`rounded-control hover:bg-hover block w-full px-1 py-1 text-left -outline-offset-1 ${overdue ? 'bg-overdue-wash text-overdue' : ''}`}
      onClick={() => {
        editAssessment({ assessment })
      }}
    >
      <span className="flex items-center gap-1">
        {subject && (
          <span className="min-w-0">
            <SubjectBadge subject={subject} />
          </span>
        )}
        {icon && <Icon name={icon} className="ml-auto size-3.5" />}
      </span>
      <span className="condensed text-small mt-0.5 block font-semibold break-words">
        {dueTime(assessment.due)} {assessment.title}
      </span>
      {/* The icon is visible, so its meaning is spelled out too. */}
      {(overdue || isDone(assessment)) && (
        <span className="condensed text-small block">{overdue ? 'Overdue' : STATUS_LABELS[assessment.status]}</span>
      )}
    </button>
  )
}

export function CalendarPage() {
  const data = useAppData()
  const now = useNow()
  const { editAssessment } = useEditor()
  const [offset, setOffset] = useState(0)
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const monthKey = dayKey(month).slice(0, 7)
  const weeks = monthWeeks(month)
  const assessments = activeAssessments(data).sort(byDue)
  const byDay = new Map(groupByDay(assessments).map(({ day, items }) => [day, items]))
  const inMonth = assessments.filter((item) => dueDay(item.due).startsWith(monthKey))

  return (
    <>
      <PageHeading title={<span aria-live="polite">{formatMonthYear(month)}</span>}>
        <Button
          aria-label="Previous month"
          onClick={() => {
            setOffset(offset - 1)
          }}
        >
          <Icon name="previous" />
        </Button>
        <Button
          onClick={() => {
            setOffset(0)
          }}
        >
          This month
        </Button>
        <Button
          aria-label="Next month"
          onClick={() => {
            setOffset(offset + 1)
          }}
        >
          <Icon name="next" />
        </Button>
      </PageHeading>

      {assessments.length === 0 ? (
        <EmptyState
          title="Your calendar is empty"
          actions={
            <Button
              variant="primary"
              onClick={() => {
                editAssessment()
              }}
            >
              Add assessment
            </Button>
          }
        >
          <p>Every assessment you add appears here on its due date.</p>
        </EmptyState>
      ) : (
        <>
          <div className="border-ink border-t-2 md:hidden">
            {inMonth.length > 0 ? (
              <DeadlineList assessments={inMonth} />
            ) : (
              <p className="bg-sheet border-rule border-b px-4 py-5">Nothing is due in {formatMonthYear(month)}.</p>
            )}
          </div>
          <table className="border-ink bg-sheet hidden w-full table-fixed border-t-2 md:table">
            <caption className="sr-only">Assessments due in {formatMonthYear(month)}</caption>
            <thead>
              <tr>
                {weeks[0]?.map((day) => (
                  <th key={day.getDay()} scope="col" className="border-control border-b px-2 py-1 text-left font-semibold">
                    {formatWeekday(day)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={dayKey(week[0] ?? month)}>
                  {week.map((day) => {
                    const key = dayKey(day)
                    const isToday = key === dayKey(now)
                    const outside = day.getMonth() !== month.getMonth()
                    return (
                      <td
                        key={key}
                        className={`border-rule h-28 border-r border-b p-1 align-top last:border-r-0 ${outside ? 'bg-paper text-ink-soft' : ''}`}
                      >
                        <span className={`mb-1 inline-flex items-baseline gap-1.5 px-1 py-0.5 ${isToday ? 'bg-today text-on-today' : ''}`}>
                          <span className="sr-only">{formatFullDate(day)}</span>
                          <span aria-hidden="true" className="numeral text-title">
                            {day.getDate()}
                          </span>
                          {isToday && <span className="condensed text-small font-semibold">Today</span>}
                        </span>
                        {byDay.get(key)?.map((item) => (
                          <CalendarItem key={item.id} assessment={item} />
                        ))}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}

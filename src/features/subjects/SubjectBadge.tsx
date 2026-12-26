import type { Subject, SubjectColour } from '../../lib/model'

export function subjectColour(colour: SubjectColour): string {
  return `var(--color-subject-${colour})`
}

/** The subject code as a route badge, like a line number on a transport timetable. */
export function SubjectBadge({ subject, large = false }: { subject: Subject; large?: boolean }) {
  return (
    <span
      className={`condensed rounded-control inline-block max-w-full truncate font-bold text-white ${large ? 'text-title px-2 py-1' : 'text-small px-1.5 py-0.5'}`}
      style={{ backgroundColor: subjectColour(subject.colour) }}
    >
      {subject.code}
    </span>
  )
}

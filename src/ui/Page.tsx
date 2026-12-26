import type { ReactNode } from 'react'

export function PageHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <h1 className="condensed text-display font-bold">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** A section headed by a heavy rule, like a table in a printed timetable. */
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="border-ink flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 pb-1">
        <h2 className="condensed text-title font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function EmptyState({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="border-ink bg-sheet border-t-2 border-b px-4 py-8 sm:px-6">
      <h2 className="condensed text-title font-bold">{title}</h2>
      <div className="text-ink-soft mt-2 max-w-prose">{children}</div>
      {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

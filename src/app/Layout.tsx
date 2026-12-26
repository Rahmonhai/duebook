import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { useAppState, useEditor } from './context'
import { toHash, type Route } from './router'

const NAV = [
  { page: 'dashboard', label: 'Dashboard' },
  { page: 'subjects', label: 'Subjects' },
  { page: 'assessments', label: 'Assessments' },
  { page: 'calendar', label: 'Calendar' },
  { page: 'settings', label: 'Settings' },
] as const

export function Wordmark() {
  return (
    <span className="numeral text-title border-ink rounded-control inline-flex overflow-hidden border-2 leading-none">
      <span className="bg-ink text-on-ink px-1.5 py-1">Due</span>
      <span className="px-1.5 py-1">book</span>
    </span>
  )
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const { editAssessment } = useEditor()
  const state = useAppState()
  const main = useRef<HTMLElement>(null)
  const routeKey = route.page === 'subject' ? route.id : route.page
  const shownRoute = useRef(routeKey)

  // After moving to another page, start keyboard and screen reader users at its content.
  useEffect(() => {
    if (shownRoute.current === routeKey) return
    shownRoute.current = routeKey
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [routeKey])

  const isCurrent = (page: string) => route.page === page || (route.page === 'subject' && page === 'subjects')

  return (
    <div className="flex min-h-dvh flex-col">
      <button
        type="button"
        className="bg-today text-on-today sr-only z-20 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-3 focus:py-2"
        onClick={() => main.current?.focus()}
      >
        Skip to content
      </button>
      <header className="bg-sheet border-ink border-b-2">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 md:px-6 lg:gap-8">
          <a href={toHash({ page: 'dashboard' })} aria-label="Duebook dashboard" className="rounded-control">
            <Wordmark />
          </a>
          {/* One nav: a bar fixed to the bottom on phones, inline in the header on wider screens. */}
          <nav
            aria-label="Main"
            className="bg-sheet border-ink fixed inset-x-0 bottom-0 z-10 border-t-2 pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:pb-0"
          >
            <ul className="grid grid-cols-5 md:flex md:gap-1">
              {NAV.map(({ page, label }) => (
                <li key={page}>
                  <a
                    href={toHash({ page })}
                    aria-current={isCurrent(page) ? 'page' : undefined}
                    className="condensed aria-[current=page]:bg-ink aria-[current=page]:text-on-ink hover:bg-hover text-small md:text-body md:rounded-control flex min-h-14 flex-col items-center justify-center gap-1 font-semibold -outline-offset-2 md:min-h-9 md:px-2.5 lg:px-3"
                  >
                    <Icon name={page} className="size-5 md:hidden" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Button
            variant="primary"
            className="ml-auto whitespace-nowrap"
            onClick={() => {
              editAssessment(route.page === 'subject' ? { subjectId: route.id } : {})
            }}
          >
            <Icon name="plus" />
            Add assessment
          </Button>
        </div>
      </header>
      {state.kind === 'ready' && !state.saved && (
        <p role="alert" className="bg-caution-wash text-caution border-caution border-b px-4 py-2 font-semibold md:px-6">
          Your changes are not being saved. This browser is blocking site storage, or it is full. Export your data from
          Settings before closing this page.
        </p>
      )}
      <main ref={main} tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-28 md:px-6 md:pb-12">
        {children}
      </main>
    </div>
  )
}

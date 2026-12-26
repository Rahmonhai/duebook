import { useEffect, useState } from 'react'
import { AssessmentsPage } from '../features/assessments/AssessmentsPage'
import { CalendarPage } from '../features/calendar/CalendarPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { SubjectPage } from '../features/subjects/SubjectPage'
import { SubjectsPage } from '../features/subjects/SubjectsPage'
import type { Theme } from '../lib/model'
import { STORAGE_KEY } from '../lib/storage'
import { EmptyState, PageHeading } from '../ui/Page'
import { NowContext, useAppState, useStore } from './context'
import { EditorProvider } from './EditorProvider'
import { Layout } from './Layout'
import { RecoveryScreen } from './RecoveryScreen'
import { parseHash, useHash, type Route } from './router'

const TITLES: Record<Route['page'], string> = {
  dashboard: 'Dashboard',
  subjects: 'Subjects',
  subject: 'Subject',
  assessments: 'Assessments',
  calendar: 'Calendar',
  settings: 'Settings',
  'not-found': 'Page not found',
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'dashboard':
      return <DashboardPage />
    case 'subjects':
      return <SubjectsPage />
    case 'subject':
      return <SubjectPage id={route.id} />
    case 'assessments':
      return <AssessmentsPage />
    case 'calendar':
      return <CalendarPage />
    case 'settings':
      return <SettingsPage />
    case 'not-found':
      return (
        <>
          <PageHeading title="Page not found" />
          <EmptyState title="There is nothing at this address">Choose a page from the menu to carry on.</EmptyState>
        </>
      )
  }
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => {
      setNow(new Date())
    }
    const timer = setInterval(tick, 30_000)
    // Timers pause while a laptop sleeps, so catch up as soon as the tab is seen again.
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

function useTheme(theme: Theme) {
  useEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && systemDark.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    systemDark.addEventListener('change', apply)
    return () => {
      systemDark.removeEventListener('change', apply)
    }
  }, [theme])
}

export function App() {
  const store = useStore()
  const state = useAppState()
  const now = useClock()
  const route = parseHash(useHash())
  useTheme(state.kind === 'ready' ? state.data.settings.theme : 'system')

  // Follow changes made in another tab, so the two never overwrite each other.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) store.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [store])

  const subject =
    route.page === 'subject' && state.kind === 'ready' ? state.data.subjects.find(({ id }) => id === route.id) : undefined
  const title = `${subject?.code ?? TITLES[route.page]} - Duebook`
  useEffect(() => {
    document.title = title
  }, [title])

  if (state.kind === 'unreadable') return <RecoveryScreen raw={state.raw} errors={state.errors} />
  return (
    <NowContext value={now}>
      <EditorProvider>
        <Layout route={route}>
          <Page route={route} />
        </Layout>
      </EditorProvider>
    </NowContext>
  )
}

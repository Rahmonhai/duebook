import { useSyncExternalStore } from 'react'

/**
 * Routes live after the "#". GitHub Pages then always serves index.html, so refreshing
 * or sharing any page works under a repository path without server rules.
 */
export type Route =
  | { page: 'dashboard' }
  | { page: 'subjects' }
  | { page: 'subject'; id: string }
  | { page: 'assessments' }
  | { page: 'calendar' }
  | { page: 'settings' }
  | { page: 'not-found' }

export function parseHash(hash: string): Route {
  const [first, second, ...rest] = hash.replace(/^#?\/?/, '').split('/').filter(Boolean)
  if (first === undefined) return { page: 'dashboard' }
  if (first === 'subjects' && second !== undefined && rest.length === 0) return { page: 'subject', id: second }
  if (second !== undefined) return { page: 'not-found' }
  if (first === 'subjects' || first === 'assessments' || first === 'calendar' || first === 'settings') return { page: first }
  return { page: 'not-found' }
}

export function toHash(route: Exclude<Route, { page: 'not-found' }>): string {
  if (route.page === 'dashboard') return '#/'
  return route.page === 'subject' ? `#/subjects/${route.id}` : `#/${route.page}`
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => {
    window.removeEventListener('hashchange', listener)
  }
}

export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash)
}

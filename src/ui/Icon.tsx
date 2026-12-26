import type { ReactNode } from 'react'

const PATHS = {
  dashboard: <path d="M3 5h18M3 12h18M3 19h18M8 5v14" />,
  subjects: <path d="M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h5" />,
  assessments: <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h9M12 12h9M12 18h9" />,
  calendar: <path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5" />,
  settings: <path d="M3 7h10M19 7h2M3 17h2M11 17h10M13 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  previous: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  warning: <path d="M12 4L2.5 20h19zM12 10v5M12 17.2v.3" />,
  late: <path d="M12 7v5l3 3M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0" />,
  external: <path d="M13 4h7v7M20 4l-9 9M18 14v6H4V6h6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  'not-started': <path d="M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0" />,
  'in-progress': (
    <>
      <path d="M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  submitted: <path d="M4 14v6h16v-6M12 16V4M7 9l5-5 5 5" />,
  graded: (
    <>
      <path d="M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0" fill="currentColor" />
      <path d="M8 12.2l3 3 5-5.7" stroke="var(--sheet)" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

/** Always decorative: put the meaning in text beside it or in the control's label. */
export function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="square"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  )
}

import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'border-ink bg-ink text-on-ink hover:bg-ink-soft hover:border-ink-soft',
  secondary: 'border-control bg-sheet text-ink hover:bg-hover',
  quiet: 'border-transparent text-ink underline decoration-control underline-offset-4 hover:bg-hover',
}

type Variant = keyof typeof VARIANTS

function buttonClass(variant: Variant, className = '') {
  return `inline-flex min-h-11 md:min-h-9 items-center justify-center gap-2 rounded-control border px-3 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`
}

export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}

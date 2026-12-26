import { useId, type ComponentProps, type ReactNode } from 'react'
import { Icon } from './Icon'

// 16px text on small screens stops iOS zooming the page when a field is focused.
export const CONTROL_CLASS =
  'bg-sheet text-ink border-control rounded-control min-h-11 md:min-h-9 w-full border px-2.5 py-1.5 text-[1rem] md:text-body aria-invalid:border-2 aria-invalid:border-caution'

interface FieldProps {
  label: string
  error?: string | undefined
  hint?: string | undefined
  className?: string
}

interface ControlProps {
  id: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

export function Problem({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-caution text-small mt-1 flex items-start gap-1.5 font-semibold">
      <Icon name="warning" className="mt-px size-4" />
      <span>{children}</span>
    </p>
  )
}

function Field({ label, error, hint, className, children }: FieldProps & { children: (props: ControlProps) => ReactNode }) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={className}>
      <label htmlFor={id} className="text-small mb-1 block font-semibold">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? noteId : undefined })}
      {error ? (
        <Problem id={noteId}>{error}</Problem>
      ) : (
        hint && (
          <p id={noteId} className="text-ink-soft text-small mt-1">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function TextField({ label, error, hint, className, ...input }: FieldProps & ComponentProps<'input'>) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => <input {...input} {...control} className={CONTROL_CLASS} />}
    </Field>
  )
}

export function TextArea({ label, error, hint, className, ...input }: FieldProps & ComponentProps<'textarea'>) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => <textarea rows={3} {...input} {...control} className={CONTROL_CLASS} />}
    </Field>
  )
}

export function SelectField({ label, error, hint, className, children, ...input }: FieldProps & ComponentProps<'select'>) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => (
        <select {...input} {...control} className={CONTROL_CLASS}>
          {children}
        </select>
      )}
    </Field>
  )
}

/** Reads a typed number, accepting a comma as the decimal mark. Returns null when it is not a number. */
export function parseNumber(value: string): number | null {
  const text = value.trim().replace(',', '.')
  const number = Number(text)
  return text === '' || !Number.isFinite(number) ? null : number
}

/** Moves focus to the first field with a problem once the errors have been drawn. */
export function focusFirstProblem(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}

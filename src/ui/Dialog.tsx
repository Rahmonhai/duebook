import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

/**
 * A modal built on the native dialog element, which traps focus, closes on Escape and
 * returns focus afterwards. Mark the first field with data-autofocus.
 */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Ignores the late event from a dialog that has already been opened again.
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose()
      }}
      className="bg-sheet text-ink rounded-dialog border-ink m-auto max-h-[calc(100dvh-1.5rem)] w-[min(36rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto border-2"
    >
      <div className="border-ink bg-sheet sticky top-0 z-10 flex items-center justify-between gap-4 border-b-2 py-2 pr-2 pl-4">
        <h2 id={titleId} className="condensed text-title font-bold">
          {title}
        </h2>
        <Button variant="quiet" onClick={onClose} aria-label="Close">
          <Icon name="close" className="size-5" />
        </Button>
      </div>
      <div className="p-4">{children}</div>
    </dialog>
  )
}

export interface Confirmation {
  title: string
  body: ReactNode
  /** Names what happens, for example "Delete subject". */
  action: string
  onConfirm: () => void
}

export function ConfirmDialog({ title, body, action, onConfirm, onClose }: Confirmation & { onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="flex flex-col gap-3">{body}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button onClick={onClose} data-autofocus>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            onClose()
            onConfirm()
            // If the control that opened this has been deleted, keep keyboard users in the page content.
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) document.querySelector('main')?.focus()
            })
          }}
        >
          {action}
        </Button>
      </div>
    </Dialog>
  )
}

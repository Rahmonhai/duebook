import { useState } from 'react'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/Dialog'
import { Problem } from '../ui/Field'
import { downloadJson } from './download'
import { useStore } from './context'
import { Wordmark } from './Layout'

/** Shown instead of the app when stored data cannot be read. Nothing is written until the student resets. */
export function RecoveryScreen({ raw, errors }: { raw: string; errors: string[] }) {
  const store = useStore()
  const [exported, setExported] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Wordmark />
      <h1 className="condensed text-display mt-8 font-bold">Your saved data can’t be read</h1>
      <p className="mt-3">
        Nothing has been changed or deleted. Export the raw contents first, so that you have a copy to repair or import later.
        Then reset Duebook to start again.
      </p>
      <h2 className="mt-6 font-bold">What went wrong</h2>
      <ul className="mt-1 list-disc pl-5">
        {errors.slice(0, 5).map((error) => (
          <li key={error}>{error}</li>
        ))}
        {errors.length > 5 && <li>And {errors.length - 5} more.</li>}
      </ul>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() => {
            downloadJson('duebook-recovered', raw)
            setExported(true)
          }}
        >
          Export raw contents
        </Button>
        <Button
          onClick={() => {
            setConfirming(true)
          }}
        >
          Reset Duebook
        </Button>
      </div>
      <p role="status" className="mt-3">
        {exported && 'Export started. Check that the file is in your downloads before you reset.'}
      </p>
      {failed && <Problem>The browser refused to clear the data. Check that this site is allowed to store data.</Problem>}
      {confirming && (
        <ConfirmDialog
          title="Reset Duebook?"
          body={
            <p>
              This permanently removes the unreadable data from this browser.{' '}
              {exported ? 'Make sure the exported file has downloaded.' : 'You have not exported a copy yet.'}
            </p>
          }
          action="Reset Duebook"
          onConfirm={() => {
            setFailed(!store.reset())
          }}
          onClose={() => {
            setConfirming(false)
          }}
        />
      )}
    </main>
  )
}

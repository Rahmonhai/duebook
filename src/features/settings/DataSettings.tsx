import { useRef, useState, type ChangeEvent } from 'react'
import { useAppData, useEditor, useStore } from '../../app/context'
import { downloadJson } from '../../app/download'
import { hasContent, type AppData } from '../../lib/model'
import { createSampleData } from '../../lib/sampleData'
import { toExportJson } from '../../lib/storage'
import { parseAppJson } from '../../lib/validate'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'

type Message = { kind: 'done'; text: string } | { kind: 'problem'; text: string; details?: string[] }

const MAX_DETAILS = 8

const count = (total: number, noun: string) => `${total} ${noun}${total === 1 ? '' : 's'}`
const describe = (data: AppData) => `${count(data.subjects.length, 'subject')} and ${count(data.assessments.length, 'assessment')}`

export function DataSettings() {
  const store = useStore()
  const data = useAppData()
  const { confirm } = useEditor()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<Message | null>(null)

  const replaceWith = (next: AppData, done: string) => {
    setMessage(
      store.replace(next)
        ? { kind: 'done', text: done }
        : { kind: 'problem', text: 'The browser could not store this data, so nothing was changed. Its storage may be full or blocked.' },
    )
  }

  /** Asks first when there is something to lose. */
  const askToReplace = (next: AppData, title: string, action: string, done: string) => {
    if (!hasContent(data)) {
      replaceWith(next, done)
      return
    }
    confirm({
      title,
      body: (
        <>
          <p>
            Your current {describe(data)} will be permanently replaced with {describe(next)}.
          </p>
          <p>Export your data first if you want to keep a copy.</p>
        </>
      ),
      action,
      onConfirm: () => {
        replaceWith(next, done)
      },
    })
  }

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setMessage(null)
    let text: string
    try {
      text = await file.text()
    } catch {
      setMessage({ kind: 'problem', text: `${file.name} could not be opened. Your existing data has not been changed.` })
      return
    } finally {
      // Lets the same file be chosen again after it has been fixed.
      input.value = ''
    }
    const result = parseAppJson(text)
    if (result.ok) {
      askToReplace(result.data, 'Replace your data?', 'Import and replace', `Imported ${describe(result.data)} from ${file.name}.`)
    } else {
      setMessage({
        kind: 'problem',
        text: `${file.name} was not imported. Your existing data has not been changed.`,
        details: result.errors,
      })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose">
        Your data is stored only in this browser, on this device. Clearing the browser’s site data removes it, so export a backup
        now and then.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          onClick={() => {
            downloadJson('duebook', toExportJson(data, new Date()))
            setMessage({ kind: 'done', text: `Export of ${describe(data)} started. Check your downloads.` })
          }}
        >
          Export data
        </Button>
        <Button onClick={() => fileInput.current?.click()}>Import data</Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Duebook export file"
          onChange={(event) => {
            void importFile(event)
          }}
        />
        <Button
          onClick={() => {
            setMessage(null)
            askToReplace(
              { ...createSampleData(new Date()), settings: data.settings },
              'Replace your data with samples?',
              'Load sample data',
              'Sample data loaded.',
            )
          }}
        >
          Load sample data
        </Button>
        <Button
          onClick={() => {
            confirm({
              title: 'Clear all data?',
              body: <p>This permanently deletes your {describe(data)}, and resets your settings. Export first to keep a copy.</p>,
              action: 'Clear all data',
              onConfirm: () => {
                setMessage(
                  store.reset()
                    ? { kind: 'done', text: 'All data cleared.' }
                    : { kind: 'problem', text: 'The browser refused to clear the data, so nothing was changed.' },
                )
              },
            })
          }}
        >
          Clear all data
        </Button>
      </div>
      <div role="status" className="max-w-prose empty:hidden">
        {message?.kind === 'done' && <p className="font-semibold">{message.text}</p>}
        {message?.kind === 'problem' && (
          <div className="bg-caution-wash text-caution border-caution border-l-4 px-3 py-2">
            <p className="flex items-start gap-2 font-semibold">
              <Icon name="warning" className="mt-0.5 size-4" />
              <span className="min-w-0 break-words">{message.text}</span>
            </p>
            {message.details && (
              <ul className="mt-2 list-disc pl-5 break-words">
                {message.details.slice(0, MAX_DETAILS).map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
                {message.details.length > MAX_DETAILS && <li>And {message.details.length - MAX_DETAILS} more problems.</li>}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

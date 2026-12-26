import { useState, type FormEvent } from 'react'
import { useStore } from '../../app/context'
import { formatNumber } from '../../lib/marks'
import { DEFAULT_GRADE_BANDS, type GradeBand } from '../../lib/model'
import { gradeBandProblem } from '../../lib/validate'
import { Button } from '../../ui/Button'
import { CONTROL_CLASS, parseNumber, Problem } from '../../ui/Field'
import { Icon } from '../../ui/Icon'

interface Row {
  key: number
  label: string
  min: string
}

const toRows = (bands: readonly GradeBand[]): Row[] =>
  bands.map((band, key) => ({ key, label: band.label, min: formatNumber(band.min) }))

export function GradeBandsForm({
  bands,
  saved,
  onSavedChange,
}: {
  bands: GradeBand[]
  /** Kept by the page, because saving new bands starts this form again. */
  saved: boolean
  onSavedChange: (saved: boolean) => void
}) {
  const store = useStore()
  const [rows, setRows] = useState(() => toRows(bands))
  const [problem, setProblem] = useState<string | null>(null)

  const edit = (next: Row[]) => {
    setRows(next)
    setProblem(null)
    onSavedChange(false)
  }
  const change = (key: number, fields: Partial<Row>) => {
    edit(rows.map((row) => (row.key === key ? { ...row, ...fields } : row)))
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const gradeBands = rows.map((row) => ({ label: row.label.trim(), min: parseNumber(row.min) ?? NaN }))
    const found = gradeBandProblem(gradeBands)
    setProblem(found)
    onSavedChange(found === null)
    if (found === null) store.update((data) => ({ ...data, settings: { ...data.settings, gradeBands } }))
  }

  return (
    <form noValidate onSubmit={submit} className="max-w-md">
      <table className="w-full">
        <thead>
          <tr className="text-small text-left">
            <th className="pb-1 font-semibold">Grade</th>
            <th className="pb-1 font-semibold">Starts at (%)</th>
            <th>
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.key}>
              <td className="pr-2 pb-2">
                <input
                  aria-label={`Grade ${index + 1} name`}
                  className={CONTROL_CLASS}
                  value={row.label}
                  onChange={(event) => {
                    change(row.key, { label: event.target.value })
                  }}
                />
              </td>
              <td className="pr-2 pb-2">
                <input
                  aria-label={`${row.label || `Grade ${index + 1}`} starts at, percent`}
                  inputMode="decimal"
                  className={CONTROL_CLASS}
                  value={row.min}
                  onChange={(event) => {
                    change(row.key, { min: event.target.value })
                  }}
                />
              </td>
              <td className="w-11 pb-2">
                <Button
                  variant="quiet"
                  aria-label={`Remove ${row.label || `grade ${index + 1}`}`}
                  disabled={rows.length === 1}
                  onClick={() => {
                    edit(rows.filter((other) => other.key !== row.key))
                  }}
                >
                  <Icon name="close" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div role="status" className="empty:hidden">
        {problem && <Problem>{problem}</Problem>}
        {saved && <p className="font-semibold">Grade bands saved.</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" variant="primary">
          Save grade bands
        </Button>
        <Button
          onClick={() => {
            edit([{ key: Math.max(...rows.map((row) => row.key)) + 1, label: '', min: '' }, ...rows])
          }}
        >
          Add band
        </Button>
        <Button
          onClick={() => {
            edit(toRows(DEFAULT_GRADE_BANDS))
          }}
        >
          Use defaults
        </Button>
      </div>
    </form>
  )
}

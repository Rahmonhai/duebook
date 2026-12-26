import { useId, useState, type FormEvent } from 'react'
import { useAppData, useStore } from '../../app/context'
import { formatNumber } from '../../lib/marks'
import { createId, SUBJECT_COLOURS, type Subject } from '../../lib/model'
import { withSubject } from '../../lib/store'
import { Button } from '../../ui/Button'
import { focusFirstProblem, parseNumber, TextField } from '../../ui/Field'
import { subjectColour } from './SubjectBadge'

type Errors = Partial<Record<'code' | 'name' | 'creditPoints' | 'targetMark', string>>

export function SubjectForm({
  subject,
  onSaved,
  onCancel,
}: {
  subject: Subject | undefined
  onSaved: (subject: Subject) => void
  onCancel: () => void
}) {
  const store = useStore()
  const { subjects } = useAppData()
  const semesterList = useId()
  const latest = subjects.filter((other) => !other.archived).at(-1)
  const [errors, setErrors] = useState<Errors>({})
  const [code, setCode] = useState(subject?.code ?? '')
  const [name, setName] = useState(subject?.name ?? '')
  const [semester, setSemester] = useState(subject?.semester ?? latest?.semester ?? '')
  const [creditPoints, setCreditPoints] = useState(formatNumber(subject?.creditPoints ?? latest?.creditPoints ?? 6))
  const [targetMark, setTargetMark] = useState(formatNumber(subject?.targetMark ?? 75))
  const [colour, setColour] = useState(
    () => subject?.colour ?? SUBJECT_COLOURS.find((option) => !subjects.some((other) => other.colour === option)) ?? 'cobalt',
  )

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const points = parseNumber(creditPoints)
    const target = parseNumber(targetMark)
    const found: Errors = {}
    if (!code.trim()) found.code = 'Enter a subject code.'
    if (!name.trim()) found.name = 'Enter a subject name.'
    if (points === null || points < 0) found.creditPoints = 'Enter a number, 0 or more.'
    if (target === null || target < 0 || target > 100) found.targetMark = 'Enter a number from 0 to 100.'
    setErrors(found)
    if (Object.keys(found).length > 0 || points === null || target === null) {
      focusFirstProblem(event.currentTarget)
      return
    }
    const saved: Subject = {
      id: subject?.id ?? createId(),
      code: code.trim(),
      name: name.trim(),
      colour,
      creditPoints: points,
      semester: semester.trim(),
      targetMark: target,
      archived: subject?.archived ?? false,
    }
    store.update(withSubject(saved))
    onSaved(saved)
  }

  return (
    <form noValidate onSubmit={submit} className="grid grid-cols-2 gap-4">
      <TextField
        label="Code"
        placeholder="HIST1001"
        autoComplete="off"
        data-autofocus
        value={code}
        error={errors.code}
        onChange={(event) => {
          setCode(event.target.value)
        }}
      />
      <TextField
        label="Semester"
        placeholder="Semester 1, 2027"
        list={semesterList}
        value={semester}
        onChange={(event) => {
          setSemester(event.target.value)
        }}
      />
      <datalist id={semesterList}>
        {[...new Set(subjects.map((other) => other.semester).filter(Boolean))].map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <TextField
        label="Name"
        className="col-span-2"
        autoComplete="off"
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value)
        }}
      />
      <TextField
        label="Credit points"
        inputMode="decimal"
        value={creditPoints}
        error={errors.creditPoints}
        onChange={(event) => {
          setCreditPoints(event.target.value)
        }}
      />
      <TextField
        label="Target mark (%)"
        inputMode="decimal"
        value={targetMark}
        error={errors.targetMark}
        onChange={(event) => {
          setTargetMark(event.target.value)
        }}
      />
      <fieldset className="col-span-2">
        <legend className="text-small mb-1 font-semibold">Colour</legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {SUBJECT_COLOURS.map((option) => (
            <label
              key={option}
              className="border-rule has-checked:border-ink has-checked:bg-hover has-focus-visible:outline-focus rounded-control flex min-h-11 cursor-pointer items-center gap-2 border-2 px-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 md:min-h-9"
            >
              <input
                type="radio"
                name="colour"
                className="accent-ink outline-none"
                checked={colour === option}
                onChange={() => {
                  setColour(option)
                }}
              />
              <span aria-hidden="true" className="size-4" style={{ backgroundColor: subjectColour(option) }} />
              <span className="capitalize">{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="col-span-2 mt-1 flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          {subject ? 'Save changes' : 'Add subject'}
        </Button>
      </div>
    </form>
  )
}

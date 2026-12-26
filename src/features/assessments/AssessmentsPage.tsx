import { useState } from 'react'
import { useAppData, useEditor } from '../../app/context'
import { ASSESSMENT_TYPES, STATUS_LABELS, STATUSES } from '../../lib/model'
import { Button } from '../../ui/Button'
import { SelectField, TextField } from '../../ui/Field'
import { EmptyState, PageHeading } from '../../ui/Page'
import { DeadlineList } from './DeadlineList'
import { filterAssessments, NO_FILTERS, SORTS, type Filters, type Sort } from './filter'

export function AssessmentsPage() {
  const data = useAppData()
  const { editAssessment } = useEditor()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [sort, setSort] = useState<Sort>('due-asc')
  const change = (fields: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...fields }))
  }

  if (data.assessments.length === 0) {
    return (
      <>
        <PageHeading title="Assessments" />
        <EmptyState
          title="No assessments yet"
          actions={
            <Button
              variant="primary"
              onClick={() => {
                editAssessment()
              }}
            >
              Add assessment
            </Button>
          }
        >
          <p>Assignments, exams, quizzes and everything else with a due date are listed here, where you can search and filter them.</p>
        </EmptyState>
      </>
    )
  }

  const shown = filterAssessments(data, filters, sort)
  const archived = new Set(data.subjects.filter((subject) => subject.archived).map((subject) => subject.id))
  const hidden = filters.subject === 'current' ? data.assessments.filter((item) => archived.has(item.subjectId)).length : 0
  const subjects = [...data.subjects].sort((a, b) => a.code.localeCompare(b.code))

  return (
    <>
      <PageHeading title="Assessments" />
      <div role="search" aria-label="Assessments" className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-[2fr_1.5fr_1fr_1fr_1.5fr]">
        <TextField
          label="Search"
          type="search"
          className="col-span-2 lg:col-span-1"
          value={filters.search}
          onChange={(event) => {
            change({ search: event.target.value })
          }}
        />
        <SelectField
          label="Subject"
          className="md:col-span-2 lg:col-span-1"
          value={filters.subject}
          onChange={(event) => {
            change({ subject: event.target.value })
          }}
        >
          <option value="current">All current subjects</option>
          <option value="all">All, including archived</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.code} {subject.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Status"
          className="md:col-span-2 lg:col-span-1"
          value={filters.status}
          onChange={(event) => {
            change({ status: STATUSES.find((status) => status === event.target.value) ?? '' })
          }}
        >
          <option value="">Any status</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Type"
          className="md:col-span-3 lg:col-span-1"
          value={filters.type}
          onChange={(event) => {
            change({ type: ASSESSMENT_TYPES.find((type) => type === event.target.value) ?? '' })
          }}
        >
          <option value="">Any type</option>
          {ASSESSMENT_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </SelectField>
        <SelectField
          label="Sort by"
          className="md:col-span-3 lg:col-span-1"
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as Sort)
          }}
        >
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      <p role="status" className="border-ink border-b-2 pb-1 font-semibold">
        {shown.length} {shown.length === 1 ? 'assessment' : 'assessments'}
        {hidden > 0 && <span className="text-ink-soft font-normal"> ({hidden} more in archived subjects)</span>}
      </p>
      {shown.length > 0 ? (
        <DeadlineList assessments={shown} />
      ) : (
        <div className="bg-sheet border-rule border-b px-4 py-6">
          <p>Nothing matches this search and these filters.</p>
          <Button
            className="mt-3"
            onClick={() => {
              setFilters(NO_FILTERS)
            }}
          >
            Clear search and filters
          </Button>
        </div>
      )}
    </>
  )
}

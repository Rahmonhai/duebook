import { useState } from 'react'
import { useAppData, useStore } from '../../app/context'
import { THEMES, type Theme } from '../../lib/model'
import { PageHeading, Section } from '../../ui/Page'
import { DataSettings } from './DataSettings'
import { GradeBandsForm } from './GradeBandsForm'

const THEME_LABELS: Record<Theme, string> = { system: 'Match my device', light: 'Light', dark: 'Dark' }

export function SettingsPage() {
  const store = useStore()
  const { settings } = useAppData()
  const [bandsSaved, setBandsSaved] = useState(false)
  return (
    <>
      <PageHeading title="Settings" />
      <Section title="Theme">
        <fieldset className="flex flex-wrap gap-2 pt-3">
          <legend className="sr-only">Theme</legend>
          {THEMES.map((theme) => (
            <label
              key={theme}
              className="border-rule bg-sheet has-checked:border-ink has-focus-visible:outline-focus rounded-control flex min-h-11 cursor-pointer items-center gap-2 border-2 px-3 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 md:min-h-9"
            >
              <input
                type="radio"
                name="theme"
                className="accent-ink outline-none"
                checked={settings.theme === theme}
                onChange={() => {
                  store.update((data) => ({ ...data, settings: { ...data.settings, theme } }))
                }}
              />
              {THEME_LABELS[theme]}
            </label>
          ))}
        </fieldset>
      </Section>
      <Section title="Grade bands">
        <p className="max-w-prose py-3">Set the lowest mark for each grade, from highest to lowest. The last one must start at 0.</p>
        {/* Starts again from the stored bands whenever they change, for example after an import. */}
        <GradeBandsForm
          key={JSON.stringify(settings.gradeBands)}
          bands={settings.gradeBands}
          saved={bandsSaved}
          onSavedChange={setBandsSaved}
        />
      </Section>
      <Section title="Your data">
        <div className="pt-3">
          <DataSettings />
        </div>
      </Section>
    </>
  )
}

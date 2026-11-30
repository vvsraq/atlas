import { useEffect, useRef, useState } from 'react'
import { experienceLevels, modes, plannedWeek, themes, type InterfaceSettings } from './interfaceSettings'
import { weekdays } from './training/splits'
import { BrandMark, Icon } from './scene'
import { prHint } from './workoutRecords'

const experienceNotes = ['Up to three exercises per planned workout.', 'Full exercise list in planned workouts.', 'Full exercise list in planned workouts.']
const setupDefaults = 'Defaults: unknown experience (neutral guidance and full plans), Beginner logging, System theme, and no scheduled days.'
const modeLabels = ['Beginner', 'Expert']
const modeNotes = ['Shows weight and reps.', 'Also shows reps left, personal records, weekly totals, and exercise aliases.']

function Options<T extends string>({ label, values, value, notes, labels, onChange }: {
  label: string
  values: readonly T[]
  value: string
  notes?: readonly string[]
  labels?: readonly string[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="setup-options">
      <legend>{label}</legend>
      {values.map((option, index) => (
        <label className="setup-option" key={option}>
          <input type="radio" checked={value === option} onChange={() => onChange(option)} name={label} />
          <span>{labels?.[index] ?? option}{notes && <small>{notes[index]}</small>}</span>
          {value === option && <Icon name="check" size={18} />}
        </label>
      ))}
    </fieldset>
  )
}

function DayChoices({ days, change }: { days: number[]; change: (days: number[]) => void }) {
  return (
    <div className="day-choices" role="group" aria-label="Training days">
      {weekdays.map((name, index) => (
        <button key={name} type="button" aria-label={name} aria-pressed={days.includes(index)}
          onClick={() => change(days.includes(index)
            ? days.filter(day => day !== index)
            : [...days, index].sort((a, b) => a - b))}>
          {name.slice(0, 3)}
        </button>
      ))}
    </div>
  )
}

export function Onboarding({ settings, finish, cancel }: {
  settings: InterfaceSettings
  finish: (patch: Partial<InterfaceSettings>, start?: boolean) => void
  cancel?: () => void
}) {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState(settings)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [step])
  const update = (patch: Partial<InterfaceSettings>) => setDraft(previous => ({ ...previous, ...patch }))
  const complete = (start: boolean) => finish({
    experience: draft.experience, mode: draft.mode, theme: draft.theme, days: draft.days, setupDone: true,
  }, start)

  return (
    <div className="screen setup" data-step={step}>
      {step === 0 ? (
        <>
          <div className="setup-masthead"><BrandMark />
            <button className="text-button" aria-label={cancel ? 'Cancel setup' : 'Skip setup, start logging'}
              onClick={() => cancel ? cancel() : finish({ setupDone: true })}>{cancel ? 'Cancel setup' : 'Skip setup'}</button>
          </div>
          <h1 ref={heading} tabIndex={-1}>Choose your view</h1>
          <p className="form-note">You can switch any time in Settings.</p>
          <Options label="Logging mode" values={modes} labels={modeLabels}
            value={draft.mode} notes={modeNotes} onChange={mode => update({ mode })} />
          <details className="setup-preferences">
            <summary>Training preferences and theme</summary>
            <Options label="Lifting experience (optional)" values={experienceLevels}
              value={draft.experience} notes={experienceNotes} onChange={experience => update({ experience })} />
            <Options label="Theme" values={themes} value={draft.theme}
              notes={['Follows your device appearance.', 'Uses a light background.', 'Uses a dark background.']}
              onChange={theme => update({ theme })} />
            <p className="form-note">{setupDefaults}</p>
          </details>
          <button className="primary" onClick={() => setStep(1)}>Continue</button>
        </>
      ) : step === 1 ? (
        <>
          <div className="setup-progress">
            <button className="back" aria-label="Back" onClick={() => setStep(0)}><Icon name="left" /></button>
            <progress aria-label="Setup progress" value={2} max={3} /><span>2 of 3</span>
          </div>
          <h1 ref={heading} tabIndex={-1}>Which days can you train?</h1>
          <p className="form-note">Optional. These days show planned workouts on Home. Skip to leave the schedule open.</p>
          <DayChoices days={draft.days} change={days => update({ days })} />
          <button className="primary" disabled={!draft.days.length}
            aria-describedby={!draft.days.length ? 'setup-reason' : undefined} onClick={() => setStep(2)}>Next</button>
          {!draft.days.length && <p id="setup-reason" className="form-note">Pick a day to continue.</p>}
          <button className="text-button" onClick={() => { update({ days: [] }); setStep(2) }}>Skip this one</button>
        </>
      ) : (
        <>
          <div className="setup-progress">
            <button className="back" aria-label="Back" onClick={() => setStep(1)}><Icon name="left" /></button>
            <progress aria-label="Setup progress" value={3} max={3} /><span>3 of 3</span>
          </div>
          <h1 ref={heading} tabIndex={-1}>Your first plan</h1>
          <p className="form-note">{draft.days.length
            ? `${draft.days.length} ${draft.days.length === 1 ? 'day' : 'days'} selected. Open workouts are days you can plan yourself.`
            : 'Log whenever you have time.'} {draft.experience === experienceLevels[0]
              ? 'Start with moves you know. Use the Library for help with setup.'
              : 'Start with a workout you already do, or browse Training for ideas.'}</p>
          {draft.days.length > 0 && <ul className="plan-days">{plannedWeek(draft).map(session => (
            <li key={session.day}><strong>{weekdays[session.day]}</strong><span>{session.name}
              {session.exercises.length > 0 && <small>{session.exercises.join(", ")}</small>}</span></li>
          ))}</ul>}
          <p className="form-note">{draft.experience || 'Unknown experience'} · {draft.mode} logging · {draft.theme} theme</p>
          <p className="form-note">You can change your answers in Settings.</p>
          <button className="primary" onClick={() => complete(true)}>Start workout</button>
          <button className="secondary" onClick={() => complete(false)}>Save plan</button>
          <button className="text-button" onClick={() => setStep(1)}>Change the plan</button>
        </>
      )}
    </div>
  )
}

export function InterfaceSettingsScreen({ settings, save, redo, backup, switchJournal, targets, targetsSet, hydration }: {
  settings: InterfaceSettings
  save: (patch: Partial<InterfaceSettings>) => void
  redo: () => void
  backup: () => void
  switchJournal: () => void
  targets: () => void
  targetsSet: boolean
  hydration: () => void
}) {
  return (
    <div className="screen settings-screen">
      <h1 tabIndex={-1}>Settings</h1>
      <p className="form-note">{setupDefaults}</p>
      <section className="settings-group" aria-label="Look">
        <h2>Appearance and logging</h2>
        <label>Theme<select value={settings.theme} onChange={event => save({ theme: event.target.value as InterfaceSettings['theme'] })}>
          {themes.map(theme => <option key={theme}>{theme}</option>)}
        </select></label>
        <p className="form-note">System follows your device. Atlas dark is the default look. Gold & Red, Black & Purple, and White & Blue stay fixed on this device.</p>
        <label>Logging mode<select value={settings.mode} onChange={event => save({ mode: event.target.value as InterfaceSettings['mode'] })}>
          {modes.map((mode, index) => <option key={mode} value={mode}>{modeLabels[index]}</option>)}
        </select></label>
        <p className="form-note">{modeNotes[modes.indexOf(settings.mode)]}</p>
        {settings.mode === modes[1] && <p className="form-note">{prHint}</p>}
      </section>
      <section className="settings-group" aria-label="Training preferences">
        <h2>Training preferences</h2>
        <label>Lifting experience<select value={settings.experience} onChange={event => save({ experience: event.target.value as InterfaceSettings['experience'] })}>
          <option value="">Not set</option>
          {experienceLevels.map(level => <option key={level}>{level}</option>)}
        </select></label>
        <p className="form-note">Just starting shortens planned workouts. Unknown experience uses neutral guidance and full plans.</p>
        <p className="form-note">Selected days mark planned workouts on Home.</p>
        <DayChoices days={settings.days} change={days => save({ days })} />
      </section>
      <section className="settings-group" aria-label="Where things are">
        <h2>Where things are</h2>
        <a className="settings-link" href="#/nutrition/learn">Nutrition → Learn <Icon name="right" size={16} /></a>
        <a className="settings-link" href="#/progress">Progress → Joint Action Coverage <Icon name="right" size={16} /></a>
        <a className="settings-link" href="#/training">Workouts → Training <Icon name="right" size={16} /></a>
        <a className="settings-link" href="#/anatomy">Workouts → Anatomy <Icon name="right" size={16} /></a>
        <a className="settings-link" href="#/friends">Friends <Icon name="right" size={16} /></a>
      </section>
      <section className="settings-group" aria-label="Body and targets">
        <h2>Body and targets</h2>
        <button className="settings-link" onClick={targets}>{targetsSet ? 'Macro targets' : 'Set your own macro targets'} <Icon name="right" size={16} /></button>
        <button className="settings-link" onClick={hydration}>Hydration settings <Icon name="right" size={16} /></button>
        <p className="form-note">Optional. Calorie, macro and nutrient goals are only numbers you type. They stay on this device.</p>
      </section>
      <section className="settings-group" aria-label="Journal">
        <h2>Journal</h2>
        <button className="settings-link" onClick={backup}>Export or restore journal <Icon name="right" size={16} /></button>
        <button className="settings-link" onClick={switchJournal}>Switch journal <Icon name="right" size={16} /></button>
        <a className="settings-link" href="#/profile">Profile <Icon name="right" size={16} /></a>
        <button className="settings-link" onClick={redo}>Redo setup <Icon name="right" size={16} /></button>
      </section>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { experienceLevels, modes, plannedWeek, themes, type InterfaceSettings } from './interfaceSettings'
import { weekdays } from './training/splits'
import { Icon, asset } from './scene'

const experienceNotes = ['New, or under 6 months', '6 months to 2 years', '2 years or more']
const modeNotes = ['Weight, reps, done.', 'Shows personal records and exercise aliases.']

function Options<T extends string>({ label, values, value, notes, onChange }: {
  label: string
  values: readonly T[]
  value: string
  notes?: readonly string[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="setup-options">
      <legend>{label}</legend>
      {values.map((option, index) => (
        <label className="setup-option" key={option}>
          <input type="radio" checked={value === option} onChange={() => onChange(option)} name={label} />
          <span>{option}{notes && <small>{notes[index]}</small>}</span>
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
    experience: draft.experience, mode: draft.mode, days: draft.days, setupDone: true,
  }, start)

  return (
    <div className="screen setup">
      {step === 0 ? (
        <>
          <img className="setup-mark" src={asset('atlas-60.png')} alt="Atlas" width="60" height="60" />
          <h1 ref={heading} tabIndex={-1}>Write down your lifts. Watch them add up.</h1>
          <Options label="How long have you been lifting?" values={experienceLevels}
            value={draft.experience} notes={experienceNotes} onChange={experience => update({ experience })} />
          <Options label="How should Atlas look?" values={modes}
            value={draft.mode} notes={modeNotes} onChange={mode => update({ mode })} />
          <p className="form-note">You can change both in Settings.</p>
          <button className="primary" disabled={!draft.experience}
            aria-describedby={!draft.experience ? 'setup-reason' : undefined} onClick={() => setStep(1)}>Continue</button>
          {!draft.experience && <p id="setup-reason" className="form-note">Pick your lifting experience to continue.</p>}
          <button className="text-button" onClick={() => cancel ? cancel() : finish({ setupDone: true })}>
            {cancel ? 'Cancel setup' : 'Skip setup, start logging'}
          </button>
        </>
      ) : step === 1 ? (
        <>
          <div className="setup-progress">
            <button className="back" aria-label="Back" onClick={() => setStep(0)}><Icon name="left" /></button>
            <progress aria-label="Setup progress" value={2} max={3} /><span>2 of 3</span>
          </div>
          <h1 ref={heading} tabIndex={-1}>Which days can you train?</h1>
          <p className="form-note">Pick the days that fit your week.</p>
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
          <p className="form-note">You can change your answers in Settings.</p>
          <button className="primary" onClick={() => complete(true)}>Start workout</button>
          <button className="secondary" onClick={() => complete(false)}>Save plan</button>
          <button className="text-button" onClick={() => setStep(1)}>Change the plan</button>
        </>
      )}
    </div>
  )
}

export function InterfaceSettingsScreen({ settings, save, redo, backup, switchJournal }: {
  settings: InterfaceSettings
  save: (patch: Partial<InterfaceSettings>) => void
  redo: () => void
  backup: () => void
  switchJournal: () => void
}) {
  return (
    <div className="screen settings-screen">
      <h1 tabIndex={-1}>You</h1>
      <p className="form-note">Tap any answer to change it.</p>
      <section className="settings-group" aria-label="Look">
        <h2>Look</h2>
        <label>Theme<select value={settings.theme} onChange={event => save({ theme: event.target.value as InterfaceSettings['theme'] })}>
          {themes.map(theme => <option key={theme}>{theme}</option>)}
        </select></label>
        <label>Logging mode<select value={settings.mode} onChange={event => save({ mode: event.target.value as InterfaceSettings['mode'] })}>
          {modes.map(mode => <option key={mode}>{mode}</option>)}
        </select></label>
      </section>
      <section className="settings-group" aria-label="Training">
        <h2>Training</h2>
        <label>Lifting experience<select value={settings.experience} onChange={event => save({ experience: event.target.value as InterfaceSettings['experience'] })}>
          <option value="">Not set</option>
          {experienceLevels.map(level => <option key={level}>{level}</option>)}
        </select></label>
        <DayChoices days={settings.days} change={days => save({ days })} />
      </section>
      <section className="settings-group" aria-label="Journal">
        <h2>Journal</h2>
        <button className="settings-link" onClick={backup}>Back up and restore <Icon name="right" size={16} /></button>
        <button className="settings-link" onClick={switchJournal}>Switch journal <Icon name="right" size={16} /></button>
        <a className="settings-link" href="#/profile">Profile <Icon name="right" size={16} /></a>
        <button className="settings-link" onClick={redo}>Redo setup <Icon name="right" size={16} /></button>
      </section>
    </div>
  )
}

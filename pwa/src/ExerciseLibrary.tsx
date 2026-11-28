import { useMemo, useState } from 'react'
import {
  categoryNotes,
  equipmentLabels,
  libraryDisclaimer,
  muscleLabels,
  type Equipment,
  type Exercise,
  type Muscle,
} from './exercises/catalog.ts'
import { filterExercises } from './exercises/query.ts'
import { jointActionLabels, type JointAction } from './jointActions.ts'
import { Icon } from './scene'

const muscles = Object.entries(muscleLabels) as [Muscle, string][]
const equipment = Object.entries(equipmentLabels) as [Equipment, string][]
const actions = (Object.entries(jointActionLabels) as [JointAction, string][])
  .sort((a, b) => a[1].localeCompare(b[1]))

export function ExerciseLibrary({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | ''>('')
  const [gear, setGear] = useState<Equipment | ''>('')
  const [action, setAction] = useState<JointAction | ''>('')
  const [selected, setSelected] = useState<Exercise | null>(null)
  const matches = useMemo(
    () => filterExercises({ query, muscle, equipment: gear, action }),
    [query, muscle, gear, action],
  )
  const filtered = Boolean(muscle || gear || action || query.trim())

  if (selected) {
    const note = categoryNotes[selected.equipment]
    return (
      <div className="screen connecting exercise-library">
        <div className="detail-title">
          <button type="button" className="back" aria-label="Back to library" onClick={() => setSelected(null)}>
            <Icon name="left" size={25} />
          </button>
          <h1>{selected.name}</h1>
        </div>
        <article className="panel library-detail" aria-label={selected.name}>
          <p className="form-note">{equipmentLabels[selected.equipment]}</p>
          <h2>Muscles</h2>
          <p>Primary: {selected.primary.map(item => muscleLabels[item]).join(', ')}</p>
          <p>Secondary: {selected.secondary.length ? selected.secondary.map(item => muscleLabels[item]).join(', ') : 'None'}</p>
          <h2>Joint actions</h2>
          <ul>
            {selected.actions.map(item => <li key={item}>{jointActionLabels[item]}</li>)}
          </ul>
          <h2>How to</h2>
          <ol aria-label="How to">
            {selected.cues.map(cue => <li key={cue}>{cue}</li>)}
          </ol>
          <h2>Common mistakes</h2>
          <ul aria-label="Common mistakes">
            {selected.mistakes.map(mistake => <li key={mistake}>{mistake}</li>)}
          </ul>
          {selected.aliases.length > 0 && (
            <>
              <h2>Also counts as</h2>
              <p>{selected.aliases.join(', ')}</p>
            </>
          )}
          <h2>Source note</h2>
          <p className="form-note">{note}</p>
          <p className="form-note">{libraryDisclaimer}</p>
        </article>
      </div>
    )
  }

  return (
    <div className="screen connecting exercise-library">
      <div className="detail-title">
        <button type="button" className="back" aria-label="Back to Workouts" onClick={onBack}>
          <Icon name="left" size={25} />
        </button>
        <h1>Exercise Library</h1>
      </div>
      <p className="form-note library-note">
        Search common gym exercises on this device. Logging a library name counts its joint actions in Coverage.
      </p>
      <div className="library-tools">
        <label>
          Search exercises
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Name, alias, or muscle"
            maxLength={80}
          />
        </label>
        <section className="panel library-filters" aria-label="Exercise filters">
          <label>
            Muscle
            <select value={muscle} onChange={event => setMuscle(event.target.value as Muscle | '')}>
              <option value="">All muscles</option>
              {muscles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Equipment
            <select value={gear} onChange={event => setGear(event.target.value as Equipment | '')}>
              <option value="">All equipment</option>
              {equipment.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Joint action
            <select value={action} onChange={event => setAction(event.target.value as JointAction | '')}>
              <option value="">All joint actions</option>
              {actions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {filtered && (
            <button type="button" className="text-button" onClick={() => { setQuery(''); setMuscle(''); setGear(''); setAction('') }}>
              Clear filters
            </button>
          )}
          {gear && <p className="form-note">{categoryNotes[gear]}</p>}
        </section>
      </div>
      <section className="panel list" aria-label="Exercise results">
        <p className="form-note">{matches.length} {matches.length === 1 ? 'exercise' : 'exercises'}</p>
        {matches.length ? matches.map(exercise => (
          <button type="button" className="row" key={exercise.name} onClick={() => setSelected(exercise)}>
            <i><Icon name="workouts" /></i>
            <span className="row-content">
              <span className="row-label">
                {exercise.name}
                <small>{equipmentLabels[exercise.equipment]} · {exercise.primary.map(item => muscleLabels[item]).join(', ')}</small>
              </span>
              <Icon name="right" size={15} />
            </span>
          </button>
        )) : <p className="empty">No exercises match.</p>}
      </section>
      <p className="form-note">{libraryDisclaimer}</p>
    </div>
  )
}

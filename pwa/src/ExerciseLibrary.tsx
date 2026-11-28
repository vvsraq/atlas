import { useState } from 'react'
import { searchExercises } from './exercises/library'
import { categorySources, equipment, jointActionLabels, muscles, type Equipment, type Exercise, type JointAction, type Muscle } from './exercises/types'
import { Icon, Row } from './scene'

const actions = (Object.keys(jointActionLabels) as JointAction[]).sort(
  (first, second) => jointActionLabels[first].localeCompare(jointActionLabels[second]),
)

export function ExerciseLibrary({ onOpen }: { onOpen: (exercise: Exercise) => void }) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | ''>('')
  const [gear, setGear] = useState<Equipment | ''>('')
  const [action, setAction] = useState<JointAction | ''>('')
  const results = searchExercises(query, { muscle, equipment: gear, action })

  return (
    <div className="screen connecting exercise-library">
      <header className="library-heading">
        <a className="icon-button" href="#/workouts" aria-label="Back to Workouts"><Icon name="left" size={18} /></a>
        <h1>Exercise Library</h1>
      </header>
      <section className="panel list library-filters" aria-label="Library filters">
        <label>
          Search exercises
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name or alias" />
        </label>
        <div className="library-filter-grid">
          <label>
            Muscle
            <select value={muscle} onChange={event => setMuscle(event.target.value as Muscle | '')}>
              <option value="">All muscles</option>
              {muscles.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Equipment
            <select value={gear} onChange={event => setGear(event.target.value as Equipment | '')}>
              <option value="">All equipment</option>
              {equipment.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>
            Joint action
            <select value={action} onChange={event => setAction(event.target.value as JointAction | '')}>
              <option value="">All joint actions</option>
              {actions.map(key => <option key={key} value={key}>{jointActionLabels[key]}</option>)}
            </select>
          </label>
        </div>
      </section>
      <section className="panel list library-results" aria-label="Exercise results">
        <p className="form-note" role="status">{results.length} {results.length === 1 ? 'exercise' : 'exercises'}</p>
        {results.map(exercise => (
          <Row
            key={exercise.name}
            icon="workouts"
            label={exercise.name}
            description={`${exercise.primary.join(', ')} · ${exercise.equipment.join(', ')}`}
            onClick={() => onOpen(exercise)}
            arrow
          />
        ))}
        {!results.length && <p className="empty">No exercises match your search and filters.</p>}
      </section>
    </div>
  )
}

export function ExerciseDetail({ exercise }: { exercise: Exercise }) {
  return (
    <article className="library-detail">
      <dl className="library-facts">
        <div><dt>Primary muscles</dt><dd>{exercise.primary.join(', ')}</dd></div>
        <div><dt>Secondary muscles</dt><dd>{exercise.secondary.join(', ')}</dd></div>
        <div><dt>Equipment</dt><dd>{exercise.equipment.join(', ')}</dd></div>
        <div><dt>Typical joint actions</dt><dd>{exercise.actions.map(action => jointActionLabels[action]).join(', ')}</dd></div>
      </dl>
      <section>
        <h3>How to</h3>
        <p>{exercise.howTo}</p>
      </section>
      <section>
        <h3>Common mistakes</h3>
        <ul>{exercise.mistakes.map(mistake => <li key={mistake}>{mistake}</li>)}</ul>
      </section>
      <section className="library-source">
        <h3>{exercise.category} sources</h3>
        <p>{categorySources[exercise.category]}</p>
      </section>
    </article>
  )
}

import { useMemo, useRef, useState } from 'react'
import {
  categoryNotes,
  exerciseCatalog,
  equipmentLabels,
  libraryDisclaimer,
  muscleLabels,
  type Equipment,
  type Muscle,
} from './exercises/catalog.ts'
import { exerciseByName, filterExercises } from './exercises/query.ts'
import { jointActionLabels, type JointAction } from './jointActions.ts'
import { splitHref, splitsUsingExercise } from './training/reference'
import { LibraryThumbnail, MuscleDiagram, MuscleLegend } from './MuscleDiagram'
import { FormMedia } from './FormMedia'
import { formatDate, type Workout } from './data'
import { Icon } from './scene'
import { actionHref, exerciseHref, groupHref, muscleHref, musclesForExercise, withOrigin } from './anatomy/reference'

const muscles = Object.entries(muscleLabels) as [Muscle, string][]
const equipment = Object.entries(equipmentLabels) as [Equipment, string][]
const actions = (Object.entries(jointActionLabels) as [JointAction, string][])
  .sort((a, b) => a[1].localeCompare(b[1]))

function resolveExercise(path: string) {
  try {
    return exerciseByName(decodeURIComponent(path))
  } catch {
    return undefined
  }
}

export function ExerciseLibrary({ active, exercisePath, anatomyBack, trainingBack, detailed, addToWorkout, history, demo }: {
  active: boolean
  exercisePath: string
  detailed: boolean
  history: readonly Workout[]
  demo: boolean
  addToWorkout: (exercise: string) => void
  anatomyBack?: string
  trainingBack?: string
}) {
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [back, setBack] = useState(false)
  const [muscle, setMuscle] = useState<Muscle | ''>('')
  const [gear, setGear] = useState<Equipment | ''>('')
  const [action, setAction] = useState<JointAction | ''>('')
  const selected = active && exercisePath ? resolveExercise(exercisePath) : undefined
  const matches = useMemo(
    () => active && !selected ? filterExercises({ query, muscle, equipment: gear, action, back }) : [],
    [active, selected, query, muscle, gear, action, back],
  )
  const filtered = Boolean(back || muscle || gear || action || query.trim())

  if (!active) return null

  if (selected) {
    const origin = exerciseHref(selected)
    const relatedSplits = splitsUsingExercise(selected.name)
    const backLabel = trainingBack ? 'Back to Training' : anatomyBack ? 'Back to Anatomy' : 'Back to library'
    const note = categoryNotes[selected.equipment]
    const anatomyMuscles = musclesForExercise(selected)
    const frontDelts = selected.name === 'Dumbbell bench press'
    const previous = history.flatMap(workout => {
      const sets = workout.sets.filter(set => exerciseByName(set.exercise)?.name === selected.name)
      return sets.length ? [{ workout, sets }] : []
    })
    return (
      <div className="screen connecting exercise-library">
        <div className="detail-title">
          <a className="back" href={trainingBack ?? anatomyBack ?? '#/library'} aria-label={backLabel}>
            <Icon name="left" size={25} />
          </a>
          <h1 tabIndex={-1}>{selected.name}</h1>
        </div>
        <section className="panel muscle-hero" aria-label="Muscles worked">
          <MuscleDiagram primary={selected.primary} secondary={selected.secondary} frontDelts={frontDelts} />
          <MuscleLegend primary={selected.primary} secondary={selected.secondary} frontDelts={frontDelts} />
        </section>
        <article key={selected.name} className="panel library-detail" aria-label={selected.name}>
          <dl className="library-facts">
            <div><dt>Primary muscles</dt><dd><MuscleGroups groups={selected.primary} origin={origin} /></dd></div>
            <div><dt>Equipment</dt><dd>{equipmentLabels[selected.equipment]}</dd></div>
          </dl>
          <h2>How to</h2>
          <ol aria-label="How to">
            {selected.cues.map(cue => <li key={cue}>{cue}</li>)}
          </ol>
          <details className="library-more">
            <summary>More details</summary>
            <h2>Secondary muscles</h2>
            <p><MuscleGroups groups={selected.secondary} origin={origin} /></p>
            {anatomyMuscles.length > 0 && (
              <>
                <p className="form-note">Related Anatomy entries</p>
                <ul>
                  {anatomyMuscles.map(item => (
                    <li key={item.id}><a className="reference-link" href={muscleHref(item.id, '', origin)}>{item.name}</a></li>
                  ))}
                </ul>
              </>
            )}
            <h2>Joint actions</h2>
            <ul>
              {selected.actions.map(item => (
                <li key={item}><a className="reference-link" href={actionHref(item, origin)}>{jointActionLabels[item]}</a></li>
              ))}
            </ul>
            <h2>Common mistakes</h2>
            <ul aria-label="Common mistakes">
              {selected.mistakes.map(mistake => <li key={mistake}>{mistake}</li>)}
            </ul>
            {selected.aliases.length > 0 && (
              <>
                <h2>Other names</h2>
                <p>{selected.aliases.join(', ')}</p>
              </>
            )}
            {relatedSplits.length > 0 && (
              <>
                <h2>Used in splits</h2>
                <ul>
                  {relatedSplits.map(split => (
                    <li key={split.id}><a className="reference-link" href={withOrigin(splitHref(split.id), origin)}>{split.name}</a></li>
                  ))}
                </ul>
              </>
            )}
            <h2>Source note</h2>
            <p className="form-note">{note}</p>
            <p className="form-note">{libraryDisclaimer}</p>
          </details>
        </article>
        <section className="panel list exercise-history" aria-label="Exercise history">
          <h2>Exercise history</h2>
          {previous.length ? previous.slice(0, 5).map(({ workout, sets }) => (
            <p key={workout.id}><strong>{formatDate(workout.day)}</strong><span>{sets.map(set => `${set.weight} lb × ${set.reps}`).join(' · ')}</span></p>
          )) : <p className="form-note">Finished sets for this exercise will appear here.</p>}
        </section>
        <FormMedia key={selected.name + String(demo)} exercise={selected.name} demo={demo} />
        <div className="sticky-action">
          <button className="primary library-add" onClick={() => addToWorkout(selected.name)}>Add to workout</button>
        </div>
      </div>
    )
  }

  return (
    <div className="screen connecting exercise-library">
      <div className="detail-title">
        <a className="back" href="#/workouts" aria-label="Back to Workouts">
          <Icon name="left" size={25} />
        </a>
        <h1 tabIndex={-1}>Exercise Library</h1>
      </div>
      {exercisePath && <p className="form-note" role="status">Exercise entry unavailable.</p>}
      <div className="library-tools">
        <label>
          Search exercises
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={`Search ${exerciseCatalog.length} exercises`}
            maxLength={80}
          />
        </label>
        <div className="library-quick-filters" role="group" aria-label="Quick filters">
          <button type="button" aria-pressed={back} onClick={() => { setBack(!back); setMuscle('') }}>
            Back
          </button>
          {(['chest', 'quads'] as const).map(group => (
            <button key={group} type="button" aria-pressed={muscle === group}
              onClick={() => { setBack(false); setMuscle(muscle === group ? '' : group) }}>
              {muscleLabels[group]}
            </button>
          ))}
        </div>
        <section className="panel library-filters" aria-label="Exercise filters">
          <label>
            Muscle
            <select aria-label="Muscle" value={muscle} onChange={event => setMuscle(event.target.value as Muscle | '')}>
              <option value="">All muscles</option>
              {muscles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Equipment
            <select aria-label="Equipment" value={gear} onChange={event => setGear(event.target.value as Equipment | '')}>
              <option value="">All equipment</option>
              {equipment.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Joint action
            <select aria-label="Joint action" value={action} onChange={event => setAction(event.target.value as JointAction | '')}>
              <option value="">All joint actions</option>
              {actions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {filtered && (
            <button type="button" className="text-button" onClick={() => {
              setBack(false)
              setQuery('')
              setMuscle('')
              setGear('')
              setAction('')
              searchRef.current?.focus()
            }}>
              Clear filters
            </button>
          )}
          {gear && <p className="form-note">{categoryNotes[gear]}</p>}
        </section>
      </div>
      <section className="panel list" aria-label="Exercise results">
        <p className={matches.length ? 'form-note' : 'empty'} role="status">{matches.length ? `${matches.length} ${matches.length === 1 ? 'exercise' : 'exercises'}` : 'No exercises match.'}</p>
        {matches.length ? matches.map(exercise => (
          <a className="row exercise-result" key={exercise.name} href={exerciseHref(exercise)}>
            <LibraryThumbnail primary={exercise.primary} secondary={exercise.secondary} frontDelts={exercise.name === 'Dumbbell bench press'} />
            <span className="row-content">
              <span className="row-label">
                {exercise.name}
                <small>{exercise.primary.map(item => muscleLabels[item]).join(', ')} · {equipmentLabels[exercise.equipment]}</small>
                {detailed && exercise.aliases.length > 0 && <small>{exercise.aliases[0]}</small>}
              </span>
              <Icon name="right" size={15} />
            </span>
          </a>
        )) : null}
      </section>
      <p className="form-note">{libraryDisclaimer}</p>
    </div>
  )
}

function MuscleGroups({ groups, origin }: { groups: readonly Muscle[]; origin: string }) {
  return groups.length ? groups.map((item, index) => (
    <span key={item}>
      {index > 0 && ', '}
      <a className="reference-link" href={groupHref(item, origin)}>{muscleLabels[item]}</a>
    </span>
  )) : 'None'
}

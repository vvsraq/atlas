import { useState, type ReactNode } from 'react'
import { muscleLabels, type Muscle } from './exercises/types.ts'
import { jointActionLabels } from './jointActions.ts'
import { regions, type MuscleEntry, type Region } from './anatomy/muscles.ts'
import {
  actionById, actionHref, anatomyActions, anatomyDisclaimer, exerciseHref, exercisesForAction,
  exercisesForMuscle, groupHref, muscleById, muscleHref, musclesForAction,
  searchActions, searchMuscles, withOrigin,
} from './anatomy/reference.ts'
import { splitHref, splitsFocusingOnGroup } from './training/reference'
import { Icon } from './scene'

const joints = [...new Set(anatomyActions.map(action => action.joint))].sort()

function ReferenceRow({ href, name, description }: { href: string; name: string; description: string }) {
  return (
    <a className="row" href={href}>
      <i><Icon name="activity" /></i>
      <span className="row-content">
        <span className="row-label">{name}<small>{description}</small></span>
        <Icon name="right" size={15} />
      </span>
    </a>
  )
}

function Detail({ name, back, backLabel = 'Back to Anatomy', children }: {
  name: string; back: string; backLabel?: string; children: ReactNode
}) {
  return (
    <>
      <div className="detail-title">
        <a className="back" href={back} aria-label={backLabel}><Icon name="left" size={25} /></a>
        <h1 tabIndex={-1}>{name}</h1>
      </div>
      <article className="panel library-detail" aria-label={name}>
        {children}
        <p className="form-note">{anatomyDisclaimer}</p>
      </article>
    </>
  )
}

function MuscleDetail({ muscle, group, trainingBack, libraryBack }: {
  muscle: MuscleEntry
  group: Muscle | ''
  trainingBack?: string
  libraryBack?: string
}) {
  const exercises = exercisesForMuscle(muscle)
  const relatedSplits = splitsFocusingOnGroup(muscle.group)
  return (
    <Detail name={muscle.name} back={libraryBack ?? groupHref(group, trainingBack)} backLabel={libraryBack ? 'Back to exercise' : undefined}>
      <p className="form-note">{muscle.region} · <a className="reference-link" href={groupHref(muscle.group, trainingBack)}>{muscleLabels[muscle.group]}</a></p>
      <p>Also called {muscle.aliases.join(', ')}</p>
      <h2>Location</h2>
      <p>{muscle.location}</p>
      <h2>Attachments</h2>
      <p><strong>Origin</strong> · {muscle.origin}</p>
      <p><strong>Insertion</strong> · {muscle.insertion}</p>
      <h2>Functions</h2>
      <p>{muscle.functions}</p>
      {muscle.actions.length > 0 && (
        <ul>
          {muscle.actions.map(action => (
            <li key={action}><a className="reference-link" href={actionHref(action, trainingBack)}>{jointActionLabels[action]}</a></li>
          ))}
        </ul>
      )}
      <h2>Training notes</h2>
      <ul>{muscle.notes.map(note => <li key={note}>{note}</li>)}</ul>
      <h2>Related exercises</h2>
      <p className="form-note">These exercises can use this muscle for movement or stability. Its contribution varies with technique.</p>
      <ul>
        {exercises.map(exercise => (
          <li key={exercise.name}><a className="reference-link" href={exerciseHref(exercise, muscleHref(muscle.id, group, trainingBack))}>{exercise.name}</a></li>
        ))}
      </ul>
      {relatedSplits.length > 0 && (
        <>
          <h2>Splits that focus on {muscleLabels[muscle.group].toLowerCase()}</h2>
          <ul>
            {relatedSplits.map(split => (
              <li key={split.id}><a className="reference-link" href={splitHref(split.id)}>{split.name}</a></li>
            ))}
          </ul>
        </>
      )}
    </Detail>
  )
}

function ActionDetail({ action, trainingBack, libraryBack }: {
  action: NonNullable<ReturnType<typeof actionById>>
  trainingBack?: string
  libraryBack?: string
}) {
  return (
    <Detail name={action.name} back={libraryBack ?? trainingBack ?? '#/anatomy/actions'} backLabel={libraryBack ? 'Back to exercise' : trainingBack ? 'Back to Training' : undefined}>
      <p>{action.definition}</p>
      <p><strong>Joint</strong> · {action.joint}</p>
      <p><strong>Plane</strong> · {action.plane}</p>
      <h2>Everyday example</h2>
      <p>{action.example}</p>
      <h2>Muscles that contribute</h2>
      <ul>
        {musclesForAction(action.id).map(muscle => (
          <li key={muscle.id}><a className="reference-link" href={muscleHref(muscle.id, '', trainingBack)}>{muscle.name}</a></li>
        ))}
      </ul>
      <h2>Example exercises</h2>
      <p className="form-note">Library exercises tagged for this action may produce it or train the muscles that resist it.</p>
      <ul>
        {exercisesForAction(action.id).map(exercise => (
          <li key={exercise.name}><a className="reference-link" href={exerciseHref(exercise, actionHref(action.id, trainingBack))}>{exercise.name}</a></li>
        ))}
      </ul>
    </Detail>
  )
}

export function Anatomy({ active, tab, id, initialGroup, trainingBack, libraryBack }: {
  tab: string
  id: string
  active: boolean
  initialGroup: Muscle | ''
  trainingBack?: string
  libraryBack?: string
}) {
  const [muscleQuery, setMuscleQuery] = useState('')
  const [actionQuery, setActionQuery] = useState('')
  const [group, setGroup] = useState(initialGroup)
  const [lastGroup, setLastGroup] = useState(initialGroup)
  if (active && lastGroup !== initialGroup) {
    setLastGroup(initialGroup)
    setGroup(initialGroup)
  }
  const [region, setRegion] = useState<Region | ''>('')
  const [joint, setJoint] = useState('')
  const showingActions = tab === 'actions'
  const muscle = tab === 'muscles' ? muscleById(id) : undefined
  const action = showingActions ? actionById(id) : undefined

  if (!active) return null

  return (
    <div className="screen connecting exercise-library">
      {muscle ? <MuscleDetail key={muscle.id} muscle={muscle} group={initialGroup} trainingBack={trainingBack} libraryBack={libraryBack} /> : action ? <ActionDetail key={action.id} action={action} trainingBack={trainingBack} libraryBack={libraryBack} /> : (
        <>
          <div className="detail-title">
            <a className="back" href={libraryBack ?? trainingBack ?? '#/workouts'} aria-label={libraryBack ? 'Back to exercise' : trainingBack ? 'Back to Training' : 'Back to Workouts'}><Icon name="left" size={25} /></a>
            <h1 tabIndex={-1}>Anatomy</h1>
          </div>
          {(id || (tab && tab !== 'muscles' && tab !== 'actions')) && <p className="form-note" role="status">Anatomy entry unavailable.</p>}
          <nav className="reference-tabs" aria-label="Anatomy sections">
            <a href={groupHref(initialGroup, libraryBack ?? trainingBack)} aria-current={!showingActions ? 'page' : undefined}>Muscles</a>
            <a href={withOrigin('#/anatomy/actions', libraryBack ?? trainingBack)} aria-current={showingActions ? 'page' : undefined}>Joint actions</a>
          </nav>
          <div className="library-tools">
            {showingActions ? (
              <>
                <label>
                  Search joint actions
                  <input value={actionQuery} onChange={event => setActionQuery(event.target.value)} placeholder="Name, joint, or movement" maxLength={80} />
                </label>
                <section className="panel library-filters" aria-label="Joint action filters">
                  <label>
                    Joint
                    <select value={joint} onChange={event => setJoint(event.target.value)}>
                      <option value="">All joints</option>
                      {joints.map(item => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                </section>
              </>
            ) : (
              <>
                <label>
                  Search muscles
                  <input value={muscleQuery} onChange={event => setMuscleQuery(event.target.value)} placeholder="Name, alias, or group" maxLength={80} />
                </label>
                <section className="panel library-filters" aria-label="Muscle filters">
                  <label>
                    Muscle group
                    <select value={group} onChange={event => setGroup(event.target.value as Muscle | '')}>
                      <option value="">All groups</option>
                      {Object.entries(muscleLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </label>
                  <label>
                    Region
                    <select value={region} onChange={event => setRegion(event.target.value as Region | '')}>
                      <option value="">All regions</option>
                      {regions.map(item => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                </section>
              </>
            )}
          </div>
          <ReferenceResults
            rows={showingActions
              ? searchActions(actionQuery, joint).map(item => ({
                name: item.name, description: item.joint, href: actionHref(item.id, libraryBack ?? trainingBack),
              }))
              : searchMuscles(muscleQuery, group, region).map(item => ({
                name: item.name, description: item.region + ' · ' + muscleLabels[item.group], href: muscleHref(item.id, initialGroup, libraryBack ?? trainingBack),
              }))}
            label={showingActions ? 'Joint action results' : 'Muscle results'}
            entryLabel={showingActions ? 'joint action' : 'muscle'}
          />
          <p className="form-note">{anatomyDisclaimer}</p>
        </>
      )}
    </div>
  )
}

function ReferenceResults({ rows, label, entryLabel }: {
  rows: { name: string; description: string; href: string }[]
  label: string
  entryLabel: string
}) {
  return (
    <section className="panel list" aria-label={label}>
      <p className="form-note" role="status">{rows.length} {entryLabel}{rows.length === 1 ? '' : 's'}</p>
      {rows.length ? rows.map(item => <ReferenceRow key={item.href} {...item} />) : (
        <p className="empty">No {entryLabel}s match.</p>
      )}
    </section>
  )
}

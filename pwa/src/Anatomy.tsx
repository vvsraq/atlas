import { useState, type ReactNode } from 'react'
import { muscleLabels, type Muscle } from './exercises/types.ts'
import { jointActionLabels } from './jointActions.ts'
import { regions, type MuscleEntry, type Region } from './anatomy/muscles.ts'
import {
  actionById, actionHref, anatomyActions, anatomyDisclaimer, exerciseHref, exercisesForAction,
  exercisesForGroup, exercisesForMuscle, groupHref, muscleById, muscleHref, musclesForAction,
  searchActions, searchMuscles,
} from './anatomy/reference.ts'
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

function Detail({ name, back, children }: { name: string; back: string; children: ReactNode }) {
  return (
    <>
      <div className="detail-title">
        <a className="back" href={back} aria-label="Back to Anatomy"><Icon name="left" size={25} /></a>
        <h1>{name}</h1>
      </div>
      <article className="panel library-detail" aria-label={name}>
        {children}
        <p className="form-note">{anatomyDisclaimer}</p>
      </article>
    </>
  )
}

function MuscleDetail({ muscle, back }: { muscle: MuscleEntry; back: string }) {
  const exercises = exercisesForMuscle(muscle)
  return (
    <Detail name={muscle.name} back={back}>
      <p className="form-note">{muscle.region} · <a className="reference-link" href={groupHref(muscle.group)}>{muscleLabels[muscle.group]}</a></p>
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
            <li key={action}><a className="reference-link" href={actionHref(action)}>{jointActionLabels[action]}</a></li>
          ))}
        </ul>
      )}
      <h2>Training notes</h2>
      <ul>{muscle.notes.map(note => <li key={note}>{note}</li>)}</ul>
      <h2>{exercises.length ? 'Related exercises' : 'Exercises for this group'}</h2>
      <p className="form-note">
        {exercises.length
          ? 'These exercises share a library muscle group and a joint action. Individual muscle involvement varies with technique.'
          : 'The library tags these exercises for the overall muscle group.'}
      </p>
      <ul>
        {(exercises.length ? exercises : exercisesForGroup(muscle.group)).map(exercise => (
          <li key={exercise.name}><a className="reference-link" href={exerciseHref(exercise)}>{exercise.name}</a></li>
        ))}
      </ul>
    </Detail>
  )
}

function ActionDetail({ action }: { action: NonNullable<ReturnType<typeof actionById>> }) {
  return (
    <Detail name={action.name} back="#/anatomy/actions">
      <p>{action.definition}</p>
      <p><strong>Joint</strong> · {action.joint}</p>
      <p><strong>Plane</strong> · {action.plane}</p>
      <h2>Everyday example</h2>
      <p>{action.example}</p>
      <h2>Muscles that contribute</h2>
      <ul>
        {musclesForAction(action.id).map(muscle => (
          <li key={muscle.id}><a className="reference-link" href={muscleHref(muscle.id)}>{muscle.name}</a></li>
        ))}
      </ul>
      <h2>Example exercises</h2>
      <p className="form-note">Library exercises tagged for this action may produce it or train the muscles that resist it.</p>
      <ul>
        {exercisesForAction(action.id).map(exercise => (
          <li key={exercise.name}><a className="reference-link" href={exerciseHref(exercise)}>{exercise.name}</a></li>
        ))}
      </ul>
    </Detail>
  )
}

export function Anatomy({ tab, id, initialGroup }: { tab: string; id: string; initialGroup: Muscle | '' }) {
  const [muscleQuery, setMuscleQuery] = useState('')
  const [actionQuery, setActionQuery] = useState('')
  const [group, setGroup] = useState(initialGroup)
  const [region, setRegion] = useState<Region | ''>('')
  const [joint, setJoint] = useState('')
  const showingActions = tab === 'actions'
  const muscle = tab === 'muscles' ? muscleById(id) : undefined
  const action = showingActions ? actionById(id) : undefined

  return (
    <div className="screen connecting exercise-library">
      {muscle ? <MuscleDetail muscle={muscle} back={groupHref(initialGroup)} /> : action ? <ActionDetail action={action} /> : (
        <>
          <div className="detail-title">
            <a className="back" href="#/workouts" aria-label="Back to Workouts"><Icon name="left" size={25} /></a>
            <h1>Anatomy</h1>
          </div>
          {id && <p className="form-note">Anatomy entry unavailable.</p>}
          <nav className="reference-tabs" aria-label="Anatomy sections">
            <a href="#/anatomy/muscles" aria-current={!showingActions ? 'page' : undefined}>Muscles</a>
            <a href="#/anatomy/actions" aria-current={showingActions ? 'page' : undefined}>Joint actions</a>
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
                name: item.name, description: item.joint, href: actionHref(item.id),
              }))
              : searchMuscles(muscleQuery, group, region).map(item => ({
                name: item.name, description: item.region + ' · ' + muscleLabels[item.group], href: muscleHref(item.id, initialGroup),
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

import { formatDate, formatNumber } from './data'
import { jointActionLabels, type CoveredSet, type JointAction, type getJointActionCoverage } from './jointActions'
import { Row, SectionTitle } from './scene'

type Coverage = ReturnType<typeof getJointActionCoverage>
const setCount = (count: number) => `${formatNumber(count)} ${count === 1 ? 'set' : 'sets'}`

export function JointActionCoverage({ coverage, onOpen }: {
  coverage: Coverage
  onOpen: (movement: JointAction) => void
}) {
  const { week, movements, untagged } = coverage
  return (
    <section className="panel list joint-action-coverage" aria-label="Joint Action Coverage">
      <SectionTitle title="Joint Action Coverage" />
      <p className="form-note">{formatDate(week[0])} – {formatDate(week[6])}</p>
      <p className="form-note">The library tracks typical lifting actions. A set can count toward several movements.</p>
      {movements.length ? (
        <>
          {movements.map(([movement, sets]) => (
            <Row
              key={movement}
              icon="activity"
              label={jointActionLabels[movement]}
              end={setCount(sets.length)}
              onClick={() => onOpen(movement)}
              arrow
            />
          ))}
        </>
      ) : <p className="empty">No tagged sets in finished workouts this week.</p>}
      {untagged > 0 && (
        <p className="form-note">
          {setCount(untagged)} without a library match. {untagged === 1 ? 'It stays' : 'They stay'} in Workout History.
        </p>
      )}
    </section>
  )
}

export function JointActionSets({ sets }: { sets: readonly CoveredSet[] }) {
  return sets.length ? (
    <div className="sheet-list">
      {sets.map(({ workout, set, number }) => (
        <Row
          key={`${workout.id}/${set.id}`}
          icon="workouts"
          label={set.exercise}
          description={`${workout.name} · ${formatDate(workout.day)} · Set ${number}`}
          end={`${formatNumber(set.reps)} reps · ${formatNumber(set.weight)} lb`}
        />
      ))}
    </div>
  ) : <p className="sheet-copy">No sets for this movement in the selected week.</p>
}

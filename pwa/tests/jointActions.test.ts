import assert from 'node:assert/strict'
import test from 'node:test'
import { type Workout } from '../src/data.ts'
import { exerciseLibrary, getJointActionCoverage, jointActionLabels } from '../src/jointActions.ts'

function workout(day: string, ...names: string[]): Workout {
  return {
    id: day,
    day,
    name: 'Test workout',
    sets: names.map((exercise, index) => ({ id: String(index), exercise, reps: 8, weight: 25 })),
  }
}

test('every library exercise has known, distinct action tags', () => {
  assert.ok(exerciseLibrary.length > 0)
  for (const exercise of exerciseLibrary) {
    assert.ok(exercise.actions.length > 0, exercise.name)
    assert.equal(new Set(exercise.actions).size, exercise.actions.length, exercise.name)
    assert.ok(exercise.actions.every(action => Object.hasOwn(jointActionLabels, action)), exercise.name)
  }
})

test('coverage takes the selected Sunday–Saturday week and indexes a set under every action', () => {
  const sunday = workout('2025-12-28', '  BARBELL   SQUAT  ', 'Goblet squat')
  const saturday = workout('2026-01-03', 'RDL', 'Custom exercise')
  const workouts = [
    workout('2025-12-27', 'Squat'),
    sunday,
    saturday,
    workout('2026-01-04', 'Squat'),
  ]
  const coverage = getJointActionCoverage(workouts, '2026-01-01')
  const movements = new Map(coverage.movements)

  assert.equal(coverage.week[0], '2025-12-28')
  assert.equal(coverage.week[6], '2026-01-03')
  assert.deepEqual(movements.get('hipExtension')?.map(({ set }) => set), [sunday.sets[0], sunday.sets[1], saturday.sets[0]])
  assert.deepEqual(movements.get('kneeExtension')?.map(({ number }) => number), [1, 2])
  assert.equal(coverage.untagged, 1)
  assert.equal(saturday.sets[1].exercise, 'Custom exercise')
})

test('known legacy spelling is recognized and unknown names never get guessed tags', () => {
  const { movements, untagged } = getJointActionCoverage([
    workout('2026-01-02', 'lat pull-down', 'Lat pulldown variation'),
  ], '2026-01-02')

  assert.deepEqual(movements.map(([action]) => action), ['elbowFlexion', 'shoulderAdduction'])
  assert.equal(untagged, 1)
})

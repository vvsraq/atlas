import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { initialState, loadState, storageKey, type Workout } from '../src/data.ts'
import { exerciseByName } from '../src/exercises/query.ts'
import { defaultInterfaceSettings, hasExistingJournal, interfaceSettingsKey, loadInterfaceSettings, plannedWeek, themeChoice } from '../src/interfaceSettings.ts'
import { mergeSavedWorkout, validateFinishedWorkout } from '../src/session.ts'
import { countRecordsInRange, personalRecords } from '../src/workoutRecords.ts'

const oldWorkout: Workout = {
  id: 'old', day: '2025-11-25', name: 'Synthetic workout',
  sets: [{ id: 'old-set', exercise: 'Bench press', reps: 8, weight: 40 }],
}

test('named themes keep a canvas color and the current dark look stays the default', () => {
  assert.equal(defaultInterfaceSettings().theme, 'System')
  assert.deepEqual(themeChoice('System', false), { attribute: 'dark', canvas: '#0B0B0F', statusBar: 'black-translucent' })
  assert.equal(themeChoice('System', true).attribute, 'light')
  assert.equal(themeChoice('Light', false).canvas, '#FAFAFC')
  assert.equal(themeChoice('Gold & Red', true).canvas, '#14080C')
  assert.equal(themeChoice('Black & Purple', false).canvas, '#000000')
  assert.equal(themeChoice('White & Blue', false).statusBar, 'default')
  assert.equal(loadInterfaceSettings({ getItem: () => '{"version":1,"setupDone":true,"theme":"Gold & Red","mode":"Detailed","experience":"","days":[]}' }).theme, 'Gold & Red')
})

test('settings default on upgrade with no settings key and recover from corruption', () => {
  const old = initialState()
  old.personal.workouts.push(oldWorkout)
  assert.equal(hasExistingJournal(initialState()), false)
  assert.equal(hasExistingJournal(old), true)
  assert.deepEqual(loadInterfaceSettings({ getItem: () => null }), defaultInterfaceSettings())
  for (const raw of ['broken', 'null', '{"version":2}']) {
    assert.deepEqual(loadInterfaceSettings({ getItem: () => raw }), defaultInterfaceSettings())
  }
})

test('settings read the separate v1 key and normalize invalid values', () => {
  const result = loadInterfaceSettings({
    getItem(key) {
      assert.equal(key, interfaceSettingsKey)
      return '{"version":1,"setupDone":true,"theme":"Light","mode":"invalid","experience":"A while","days":[5,0,0,8,"2"]}'
    },
  })
  assert.deepEqual(result, {
    version: 1, setupDone: true, theme: 'Light', mode: 'Simple', experience: 'A while', days: [0, 5],
  })
})

test('starter plan days are unique and every exercise resolves', () => {
  for (let count = 0; count <= 7; count++) {
    const days = Array.from({ length: count }, (_, index) => index)
    for (const experience of ['Just starting', 'Years'] as const) {
      const week = plannedWeek({ days, experience })
      assert.deepEqual(week.map(item => item.day), days)
      for (const item of week) {
        assert.equal(new Set(item.exercises).size, item.exercises.length)
        for (const exercise of item.exercises) assert.ok(exerciseByName(exercise), exercise)
      }
    }
  }
})

test('finishing a workout keeps the existing saved set shape', () => {
  assert.deepEqual(validateFinishedWorkout(oldWorkout), { workout: oldWorkout })
})

test('a PR is a heavier load than any earlier finished workout; ties, reps, first logs and future workouts do not count', () => {
  const workout = {
    ...oldWorkout, id: 'new', day: '2025-11-26',
    sets: [
      { ...oldWorkout.sets[0], id: 'tie' },
      { id: 'reps', exercise: ' bench press ', reps: 9, weight: 40 },
      { id: 'weight', exercise: 'Bench press', reps: 3, weight: 50 },
      { id: 'repeat', exercise: 'Bench press', reps: 3, weight: 50 },
      { id: 'unrelated', exercise: 'Seated row', reps: 4, weight: 70 },
    ],
  }
  const future = { ...workout, id: 'future', day: '2025-11-30', sets: [{ ...workout.sets[0], weight: 99 }] }
  assert.deepEqual([...personalRecords(workout, [oldWorkout, workout, future])], ['weight'])
  assert.deepEqual([...personalRecords(oldWorkout, [oldWorkout])], [])
})

test('a journal saved without RIR loads unchanged from the v1 storage key', () => {
  const state = initialState()
  state.personal.workouts.push(oldWorkout)
  const saved = JSON.stringify(state)
  assert.deepEqual(loadState({
    getItem(key) {
      assert.equal(key, 'atlas.os.react.v1')
      assert.equal(key, storageKey)
      return saved
    },
  }), state)
})

test('a v1 backup restores a prior journal without interface settings', () => {
  const state = initialState()
  state.personal.workouts.push(oldWorkout)
  const backup = JSON.stringify({ format: 'atlas-os-backup', version: 1, state })
  assert.deepEqual(decodeBackup(backup), state)
  assert.equal(Object.hasOwn(decodeBackup(backup).personal.workouts[0].sets[0], 'rir'), false)
})

test('RIR round-trips through a v1 backup in either journal, including zero', () => {
  const state = initialState()
  state.personal.workouts.push({ ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir: 0 }] })
  state.sample.workouts.push({ ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir: 2 }] })
  assert.deepEqual(decodeBackup(encodeBackup(state)), state)
})

test('invalid RIR follows the backup validator’s rejection of malformed optional fields', () => {
  for (const rir of [-1, 1.5, '2', null]) {
    const state = initialState()
    const workout = { ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir }] }
    state.personal.workouts.push(workout as Workout)
    assert.throws(() => decodeBackup(encodeBackup(state)), /invalid journal data/)
  }
})

test('a weight edit merges with a concurrent RIR edit on the same set', () => {
  const local = { ...oldWorkout, sets: [{ ...oldWorkout.sets[0], weight: 45 }] }
  const stored = { ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir: 2 }] }
  const merged = { ...local, sets: [{ ...local.sets[0], rir: 2 }] }
  assert.deepEqual(mergeSavedWorkout(oldWorkout, local, stored), merged)
  assert.deepEqual(validateFinishedWorkout(merged), { workout: merged })
})

test('weekly PR totals use earlier history and preserve the order of same-day sessions', () => {
  const record = (id: string, day: string, weight: number): Workout => ({
    ...oldWorkout, id, day, sets: [{ ...oldWorkout.sets[0], id, weight }],
  })
  const first = record('first', '2025-11-26', 45)
  const second = record('second', '2025-11-26', 45)
  const outside = record('outside', '2025-11-30', 60)
  const history = [first, oldWorkout, second, outside]
  assert.equal(countRecordsInRange(history, '2025-11-26', '2025-11-29'), 1)
  assert.deepEqual([...personalRecords(first, history)], ['first'])
  assert.equal(personalRecords(second, history).size, 0)
})

test('the Back quick filter only returns exercises that primarily train the back', async () => {
  const { filterExercises } = await import('../src/exercises/query.ts')
  const back = filterExercises({ back: true })
  assert.ok(back.length > 10)
  for (const exercise of back) {
    assert.ok(exercise.primary.some(group => ['lats', 'upperBack', 'lowerBack', 'traps'].includes(group)), exercise.name)
  }
  assert.ok(!back.some(exercise => exercise.name === 'Bench press' || exercise.name === 'Back squat'))
  const backWithChest = filterExercises({ back: true, muscle: 'chest' })
  for (const exercise of backWithChest) assert.ok([...exercise.primary, ...exercise.secondary].includes('chest'))
})

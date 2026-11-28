import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup } from '../src/backup.ts'
import { initialState, type Workout } from '../src/data.ts'
import { exerciseByName } from '../src/exercises/query.ts'
import { defaultInterfaceSettings, hasExistingJournal, interfaceSettingsKey, loadInterfaceSettings, plannedWeek } from '../src/interfaceSettings.ts'
import { loadSessions, validateFinishedWorkout } from '../src/session.ts'
import { parseRir, personalRecords } from '../src/workoutRecords.ts'

const oldWorkout: Workout = {
  id: 'old', day: '2025-11-25', name: 'Synthetic workout',
  sets: [{ id: 'old-set', exercise: 'Bench press', reps: 8, weight: 40 }],
}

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
    version: 1, setupDone: true, theme: 'Light', mode: 'Keep it simple', experience: 'A while', days: [0, 5],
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

test('optional RIR accepts zero and leaves missing or invalid values absent', () => {
  assert.equal(parseRir('0'), 0)
  assert.equal(parseRir('4'), 4)
  for (const raw of ['', ' ', '-1', '1.5', 'NaN', 'Infinity']) assert.equal(parseRir(raw), undefined)
  assert.deepEqual(validateFinishedWorkout(oldWorkout), { workout: oldWorkout })
  const withRir = { ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir: 0 }] }
  assert.deepEqual(validateFinishedWorkout(withRir), { workout: withRir })
  const invalid = { ...oldWorkout, sets: [{ ...oldWorkout.sets[0], rir: -5 }] }
  assert.deepEqual(loadSessions({ getItem: () => JSON.stringify({ personal: invalid }) }).personal, oldWorkout)
})

test('PRs beat a prior weight or rep count and ignore ties and future workouts', () => {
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
  assert.deepEqual([...personalRecords(workout, [oldWorkout, workout, future])], ['reps', 'weight'])
})

test('a v1 backup restores sets with no RIR or interface settings', () => {
  const state = initialState()
  state.personal.workouts.push(oldWorkout)
  const backup = JSON.stringify({ format: 'atlas-os-backup', version: 1, state })
  assert.deepEqual(decodeBackup(backup), state)
  assert.equal(Object.hasOwn(decodeBackup(backup).personal.workouts[0].sets[0], 'rir'), false)
})

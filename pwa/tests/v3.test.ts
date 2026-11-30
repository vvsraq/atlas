import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { initialState, summarize, type Workout } from '../src/data.ts'
import { mergeDraft, validateFinishedWorkout } from '../src/session.ts'
import { trainingStreak, weeklyTraining } from '../src/progressStats.ts'
import { isUserPhoto } from '../src/nutrition/photos.ts'

const workout: Workout = {
  id: 'test-workout', day: '2026-11-25', name: 'Test push',
  sets: [{ id: 'test-set', exercise: 'Dumbbell bench press', weight: 20, reps: 8, tempo: '3-1-1-0' }],
}
const photo = 'data:image/png;base64,AA=='

test('optional tempo, weight history and user food photos round-trip in version 1 backups', () => {
  const state = initialState()
  state.personal.workouts = [workout]
  state.personal.weightHistory = { '2026-11-25': 72 }
  state.personal.meals = [{ id: 'm', name: 'Test oats', day: workout.day, photo }]
  state.personal.foods = [{ id: 'f', name: 'Test oats', serving: '40 g', photo }]
  assert.equal(JSON.parse(encodeBackup(state)).version, 1)
  assert.deepEqual(decodeBackup(encodeBackup(state)), state)
  assert.equal(isUserPhoto('lunch.webp'), false)
  assert.equal(isUserPhoto(photo), true)
  assert.equal(isUserPhoto('data:image/svg+xml;base64,AA=='), false)
  state.personal.foods[0].photo = 'https://example.org/image.png'
  assert.throws(() => decodeBackup(encodeBackup(state)))
})

test('a stale editor retains another tab’s tempo when it edits only reps', () => {
  const local = { ...workout, sets: [{ ...workout.sets[0], reps: 9 }] }
  const remote = { ...workout, sets: [{ ...workout.sets[0], tempo: '2-0-2-0' }] }
  const merged = mergeDraft(workout, local, remote)
  assert.ok(merged)
  assert.equal(merged.sets[0].tempo, '2-0-2-0')
  assert.equal(merged.sets[0].reps, 9)
  assert.deepEqual(validateFinishedWorkout(merged), { workout: merged })
})

test('weekly training and Alfred use only finished journal records', () => {
  const previous = { ...workout, id: 'previous', day: '2026-11-24' }
  const stats = weeklyTraining([previous, workout], '2026-11-25')
  assert.deepEqual(stats.volume, [0, 0, 160, 160, 0, 0, 0])
  assert.ok(stats.primary.includes('chest'))
  assert.ok(stats.secondary.includes('triceps'))
  assert.equal(trainingStreak([previous, workout], '2026-11-26'), 2)
  const journal = initialState().personal
  journal.workouts = [previous]
  assert.match(summarize(journal, workout.day, 'What did I log in my last workout?'), /Test push/)
})

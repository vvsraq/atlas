import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { initialState, mealTotals } from '../src/data.ts'

test('backup round-trips both journals, log totals, profile, and settings', () => {
  const state = initialState()
  state.demo = false
  state.personal.meals = [{ id: 'meal', day: '2026-01-24', name: 'Test meal', calories: 425 }]
  state.personal.workouts = [{
    id: 'workout', day: '2026-01-24', name: 'Test workout',
    sets: [{ id: 'set', exercise: 'Test row', reps: 8, weight: 60 }],
  }]
  state.personal.days['2026-01-24'] = { steps: 1500 }
  state.preference = 'Test note'
  state.profile.name = 'Test profile'

  const restored = decodeBackup(encodeBackup(state))
  assert.deepEqual(restored, state)
  assert.equal(mealTotals(restored.personal.meals).calories, 425)
})

test('rejects damaged JSON, unsupported versions, and invalid nested entries', () => {
  assert.throws(() => decodeBackup('{broken'), /damaged/)
  assert.throws(() => decodeBackup('{}'), /exported from Atlas/)
  const backup = JSON.parse(encodeBackup(initialState()))
  backup.version = 2
  assert.throws(() => decodeBackup(JSON.stringify(backup)), /unsupported/)
  backup.version = 1
  backup.state.sample.meals[0].calories = '620'
  assert.throws(() => decodeBackup(JSON.stringify(backup)), /invalid journal data/)
  backup.state.sample.meals[0].calories = 620
  backup.state.personal.days = { '2026-02-30': { steps: 1000 } }
  assert.throws(() => decodeBackup(JSON.stringify(backup)), /invalid journal data/)
})

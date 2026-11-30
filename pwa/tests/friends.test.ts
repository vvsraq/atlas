import assert from 'node:assert/strict'
import test from 'node:test'
import type { Workout } from '../src/data.ts'
import { feedPreview, sampleWorkout, timeAgo } from '../src/friendsFeed.ts'
import { nextTabIndex, slidePosition, tabForScreen, tabIndexAt, tabs } from '../src/navigation.ts'

const workout = (id: string, day: string, sets: Workout['sets']): Workout => ({ id, day, name: id, sets })

test('there are at most five tabs, in a fixed order, with unique routes', () => {
  assert.ok(tabs.length <= 5)
  assert.deepEqual(tabs.map(item => item.label), ['Home', 'Workouts', 'Nutrition', 'Progress', 'Alfred'])
  assert.equal(new Set(tabs.map(item => item.route)).size, tabs.length)
})

test('screens map to their tab', () => {
  assert.equal(tabForScreen('steps'), '')
  assert.equal(tabForScreen('training'), 'workouts')
  assert.equal(tabForScreen('anatomy'), 'workouts')
  assert.equal(tabForScreen('profile'), 'profile')
  assert.equal(tabForScreen('friends'), 'friends')
  assert.equal(tabForScreen('nutrition'), 'nutrition')
})

test('pointer position picks a tab and clamps outside the bar', () => {
  assert.equal(tabIndexAt(10, 0, 500, 5), 0)
  assert.equal(tabIndexAt(150, 0, 500, 5), 1)
  assert.equal(tabIndexAt(499, 0, 500, 5), 4)
  assert.equal(tabIndexAt(-40, 0, 500, 5), 0)
  assert.equal(tabIndexAt(900, 0, 500, 5), 4)
  assert.equal(tabIndexAt(250, 100, 500, 5), 1)
  assert.equal(tabIndexAt(5, 0, 0, 5), 0)
})

test('the highlight position is fractional and stays inside the bar', () => {
  assert.equal(slidePosition(50, 0, 500, 5), 0)
  assert.equal(slidePosition(150, 0, 500, 5), 1)
  assert.equal(slidePosition(100, 0, 500, 5), 0.5)
  assert.equal(slidePosition(-80, 0, 500, 5), 0)
  assert.equal(slidePosition(999, 0, 500, 5), 4)
})

test('tab-list keys wrap and jump', () => {
  assert.equal(nextTabIndex('ArrowRight', 4, 5), 0)
  assert.equal(nextTabIndex('ArrowLeft', 0, 5), 4)
  assert.equal(nextTabIndex('Home', 3, 5), 0)
  assert.equal(nextTabIndex('End', 1, 5), 4)
  assert.equal(nextTabIndex('a', 1, 5), undefined)
})

test('the feed preview summarises the newest workout with a finished set', () => {
  const history = [
    workout('blank', '2026-01-09', [{ id: 'x', exercise: 'Squat', reps: 0, weight: 100 }]),
    workout('newest', '2026-01-08', [
      { id: 'a', exercise: 'Squat', reps: 5, weight: 100 },
      { id: 'b', exercise: 'Squat', reps: 5, weight: 110 },
      { id: 'c', exercise: 'Press', reps: 8, weight: 0 },
    ]),
    workout('older', '2026-01-01', [{ id: 'd', exercise: 'Squat', reps: 5, weight: 90 }]),
  ]
  const card = feedPreview(history, '2026-01-10')
  assert.equal(card.sample, false)
  assert.equal(card.workout.id, 'newest')
  assert.equal(card.volume, 100 * 5 + 110 * 5)
  assert.equal(card.sets, 3)
  assert.deepEqual(card.exercises.map(item => [item.name, item.sets]), [['Squat', 2], ['Press', 1]])
  assert.deepEqual(card.exercises[0].best, { weight: 110, reps: 5 })
  assert.equal(card.records, 1)
})

test('an empty journal previews clearly labelled sample data', () => {
  const card = feedPreview([], '2026-01-10')
  assert.equal(card.sample, true)
  assert.equal(card.workout.day, '2026-01-10')
  assert.equal(card.exercises.length, 4)
  assert.equal(card.records, 0)
  assert.ok(card.volume > 0)
  assert.deepEqual(sampleWorkout('2026-01-10'), sampleWorkout('2026-01-10'))
})

test('time ago reads naturally', () => {
  assert.equal(timeAgo('2026-01-10', '2026-01-10'), 'Today')
  assert.equal(timeAgo('2026-01-09', '2026-01-10'), 'Yesterday')
  assert.equal(timeAgo('2026-01-05', '2026-01-10'), '5 days ago')
  assert.equal(timeAgo('2025-12-20', '2026-01-10'), '3 weeks ago')
  assert.equal(timeAgo('2025-09-01', '2026-01-10'), '4 months ago')
  assert.equal(timeAgo('2026-01-12', '2026-01-10'), 'Today')
})

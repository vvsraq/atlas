import assert from 'node:assert/strict'
import test from 'node:test'
import { loadState, saveEntry, storageKey, type Workout } from '../src/data.ts'
import {
  activeSession, emptySessions, loadSessions, loggedSets, mergeDraft, mergeSavedWorkout, putSession, saveSessions, sessionKey,
  validateFinishedWorkout, type DraftWorkout,
} from '../src/session.ts'

const press: Workout = {
  id: 'workout',
  day: '2026-04-02',
  name: 'Resume test session',
  sets: [
    { id: 'press', exercise: 'Test press', reps: 10, weight: 40 },
    { id: 'row', exercise: 'Test row', reps: 8, weight: 60 },
  ],
}

function memory() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value) },
  }
}

test('an in-progress workout is stored apart from the journal', () => {
  const storage = memory()
  const prior = JSON.stringify({
    demo: false,
    sample: { meals: [], workouts: [], days: {}, chats: [] },
    personal: {
      meals: [{ id: 'meal', day: '2026-01-24', name: 'Test meal', calories: 425 }],
      workouts: [{ id: 'saved', day: '2026-01-24', name: 'Test workout', sets: [{ id: 'set', exercise: 'Test row', reps: 8, weight: 60 }] }],
      days: {},
      chats: [],
    },
    profile: { name: '', handle: '', bio: '' },
    goals: { steps: 0, calories: 0, protein: 0, carbs: 0, fat: 0, sleep: 0, water: 0 },
    reminders: false,
    preference: '',
  })
  storage.setItem(storageKey, prior)
  saveSessions(storage, putSession(emptySessions(), false, press))

  const journal = loadState(storage)
  assert.equal(storage.getItem(storageKey), prior)
  assert.equal(journal.personal.workouts.length, 1)
  assert.equal(journal.personal.workouts[0].name, 'Test workout')
  assert.equal(journal.personal.meals[0].calories, 425)
  assert.deepEqual(activeSession(loadSessions(storage), false), press)
  assert.equal(activeSession(loadSessions(storage), true), null)
  assert.equal(storage.getItem(sessionKey)?.includes('Test press'), true)
})

test('demo and personal sessions stay separate and corrupt session data is ignored', () => {
  const storage = memory()
  const demo = { ...press, id: 'demo-workout', name: 'Demo session' }
  saveSessions(storage, { sample: demo, personal: press })
  assert.deepEqual(loadSessions(storage), { sample: demo, personal: press })

  const raw = JSON.parse(storage.getItem(sessionKey) ?? '{}') as { sample: unknown; personal: Workout }
  raw.sample = { id: 'broken' }
  storage.setItem(sessionKey, JSON.stringify(raw))
  const loaded = loadSessions(storage)
  assert.equal(loaded.sample, null)
  assert.deepEqual(loaded.personal, press)

  storage.setItem(sessionKey, '{')
  assert.deepEqual(loadSessions(storage), emptySessions())
  assert.deepEqual(loadSessions({ getItem() { throw new Error('denied') } }), emptySessions())
})

test('a stale tab keeps newer reps when it only changes weight', () => {
  const base: DraftWorkout = {
    id: 'workout',
    day: '2026-04-02',
    name: 'Resume test session',
    sets: [{ id: 'row', exercise: 'Test row', reps: 8, weight: 60 }],
  }
  const withReps: DraftWorkout = { ...base, sets: [{ ...base.sets[0], reps: 9 }] }
  const stored = mergeDraft(base, withReps, base)
  const weightOnly: DraftWorkout = { ...base, sets: [{ ...base.sets[0], weight: 75 }] }
  const merged = mergeDraft(base, weightOnly, stored)
  assert.ok(merged)
  assert.equal(merged.sets[0].reps, 9)
  assert.equal(merged.sets[0].weight, 75)
  assert.equal(merged.sets[0].exercise, 'Test row')
})

test('a blank weight stays blank and an entered 0 stays 0', () => {
  const storage = memory()
  const draft: DraftWorkout = {
    id: 'workout',
    day: '2026-04-02',
    name: 'Blank weight session',
    sets: [
      { id: 'blank', exercise: 'Test press', reps: 10, weight: null },
      { id: 'zero', exercise: 'Test row', reps: 8, weight: 0 },
    ],
  }
  saveSessions(storage, putSession(emptySessions(), false, draft))
  const loaded = activeSession(loadSessions(storage), false)
  assert.equal(loaded?.sets[0].weight, null)
  assert.equal(loaded?.sets[1].weight, 0)
  const kept = mergeDraft(draft, draft, loaded)
  assert.equal(kept?.sets[0].weight, null)
  assert.equal(kept?.sets[1].weight, 0)
})

test('finishing a resumed workout records both sets once', () => {
  assert.deepEqual(loggedSets({ ...press, sets: [...press.sets, { id: 'empty', exercise: '  ', reps: 0, weight: 0 }] }).map(set => set.id), ['press', 'row'])
  const once = saveEntry([], press)
  const twice = saveEntry(once, { ...press, sets: press.sets })
  assert.equal(twice.length, 1)
  assert.deepEqual(twice[0].sets.map(set => [set.exercise, set.reps, set.weight]), [
    ['Test press', 10, 40],
    ['Test row', 8, 60],
  ])
})

test('saved workout edits preserve remote field changes and removed sets', () => {
  const [first] = press.sets
  const local = { ...press, sets: [{ ...first, weight: 45 }, press.sets[1]] }
  const stored = { ...press, name: 'Updated workout', sets: [{ ...first, reps: 11 }] }

  assert.deepEqual(mergeSavedWorkout(press, local, stored), {
    ...stored,
    sets: [{ ...first, reps: 11, weight: 45 }],
  })
})

test('finishing rejects incomplete workouts and accepts an explicit zero weight', () => {
  const set = { ...press.sets[0], weight: 0 }
  const draft: DraftWorkout = { ...press, name: ' Test name ', sets: [{ ...set, exercise: ' Test press ' }] }
  const invalid: DraftWorkout[] = [
    { ...draft, name: ' ' },
    { ...draft, sets: [] },
    ...[
      { exercise: ' ' }, { reps: 0 }, { reps: -1 }, { reps: 1.5 },
      { weight: null }, { weight: -1 }, { weight: Infinity }, { weight: NaN },
    ].map(change => ({ ...draft, sets: [{ ...set, ...change }] })),
  ]
  for (const workout of invalid) {
    assert.ok('error' in validateFinishedWorkout(workout))
  }
  assert.deepEqual(validateFinishedWorkout(draft), {
    workout: { ...draft, name: 'Test name', sets: [set] },
  })
})

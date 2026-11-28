import assert from 'node:assert/strict'
import test from 'node:test'
import { type Workout } from '../src/data.ts'
import {
  categoryNotes,
  equipmentLabels,
  exerciseCatalog,
  exerciseKey,
  muscleLabels,
} from '../src/exercises/catalog.ts'
import { exerciseByName, filterExercises, suggestExercises } from '../src/exercises/query.ts'
import { getJointActionCoverage, jointActionLabels } from '../src/jointActions.ts'

const banned = /injur|diagnos|\bpain\b|treatment|clinical|doctor|burn fat/i

function workout(day: string, exercise: string): Workout {
  return {
    id: day,
    day,
    name: 'Library test workout',
    sets: [{ id: 'set-1', exercise, reps: 8, weight: 25 }],
  }
}

test('library names and aliases are unique, including hyphen and spacing variants', () => {
  assert.ok(exerciseCatalog.length >= 150 && exerciseCatalog.length <= 200, String(exerciseCatalog.length))
  const owners = new Map<string, string>()
  for (const exercise of exerciseCatalog) {
    for (const label of [exercise.name, ...exercise.aliases]) {
      const key = exerciseKey(label)
      assert.notEqual(key, '', label)
      const owner = owners.get(key)
      assert.equal(owner, undefined, `${label} collides with ${owner}`)
      owners.set(key, `${exercise.name}: ${label}`)
    }
  }
})

test('every exercise has muscles, valid actions, cues, and mistakes', () => {
  const usedMuscles = new Set<string>()
  const usedActions = new Set<string>()
  const usedEquipment = new Set<string>()
  for (const exercise of exerciseCatalog) {
    assert.ok(exercise.primary.length > 0, exercise.name)
    assert.ok(exercise.actions.length > 0, exercise.name)
    assert.equal(new Set(exercise.actions).size, exercise.actions.length, exercise.name)
    assert.ok(exercise.cues.length >= 3 && exercise.cues.length <= 5, exercise.name)
    assert.ok(exercise.mistakes.length >= 2 && exercise.mistakes.length <= 3, exercise.name)
    assert.ok(exercise.aliases.length > 0, exercise.name)
    assert.ok(Object.hasOwn(equipmentLabels, exercise.equipment), exercise.name)
    assert.ok(categoryNotes[exercise.equipment].length > 40, exercise.equipment)
    usedEquipment.add(exercise.equipment)
    for (const muscle of [...exercise.primary, ...exercise.secondary]) {
      assert.ok(Object.hasOwn(muscleLabels, muscle), `${exercise.name} ${muscle}`)
      usedMuscles.add(muscle)
    }
    for (const action of exercise.actions) {
      assert.ok(Object.hasOwn(jointActionLabels, action), `${exercise.name} ${action}`)
      usedActions.add(action)
    }
    for (const text of [exercise.name, ...exercise.aliases, ...exercise.cues, ...exercise.mistakes]) {
      assert.equal(banned.test(text), false, `${exercise.name}: ${text}`)
    }
  }
  assert.deepEqual([...usedEquipment].sort(), Object.keys(equipmentLabels).sort())
  assert.deepEqual([...usedMuscles].sort(), Object.keys(muscleLabels).sort())
  assert.deepEqual([...usedActions].sort(), Object.keys(jointActionLabels).sort())
})

test('search, filters, and suggestions use the library without guessing unknown names', () => {
  assert.equal(exerciseByName('facepull')?.name, 'Face pull')
  assert.equal(exerciseByName('Lat pull-down')?.name, 'Lat pulldown')
  assert.equal(exerciseByName('not a real lift'), undefined)

  const face = filterExercises({
    query: 'face pull',
    muscle: 'shoulders',
    equipment: 'cable',
    action: 'shoulderExternalRotation',
  })
  assert.deepEqual(face.map(exercise => exercise.name), ['Face pull'])

  const suggestions = suggestExercises('face')
  assert.equal(suggestions[0]?.name, 'Face pull')
  assert.ok(suggestions.every(exercise => exerciseKey(exercise.name).includes('face') || exercise.aliases.some(alias => exerciseKey(alias).includes('face'))))
  assert.equal(suggestExercises('zzzz-unknown').length, 0)
})

test('a library name and its one-word alias count in joint action coverage', () => {
  const day = '2026-01-07'
  const named = getJointActionCoverage([workout(day, 'Face pull')], day)
  const alias = getJointActionCoverage([workout(day, 'Facepull')], day)
  const actions = ['scapularRetraction', 'shoulderExternalRotation', 'shoulderHorizontalAbduction']
  assert.equal(named.untagged, 0)
  assert.equal(alias.untagged, 0)
  assert.deepEqual(named.movements.map(([action]) => action), actions)
  assert.deepEqual(alias.movements.map(([action]) => action), actions)
})

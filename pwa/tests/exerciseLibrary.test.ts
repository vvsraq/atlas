import assert from 'node:assert/strict'
import test from 'node:test'
import { exerciseKey, exerciseLibrary, findExercise, searchExercises } from '../src/exercises/library.ts'
import { categorySources, equipment, jointActionLabels, muscles } from '../src/exercises/types.ts'

test('catalog entries have unique names and aliases, complete metadata, and a source note', () => {
  assert.ok(exerciseLibrary.length >= 150 && exerciseLibrary.length <= 200)
  const identifiers = new Set<string>()
  for (const exercise of exerciseLibrary) {
    const { name, aliases, primary, secondary, equipment: gear, actions, howTo, mistakes, category } = exercise
    for (const spelling of [name, ...aliases]) {
      const key = exerciseKey(spelling)
      assert.ok(key, name)
      assert.ok(!identifiers.has(key), `Duplicate exercise name or alias: ${spelling}`)
      assert.equal(findExercise(spelling), exercise, spelling)
      identifiers.add(key)
    }

    for (const group of [primary, secondary]) {
      assert.ok(group.length > 0, name)
      assert.ok(group.every(muscle => muscles.includes(muscle)), name)
    }
    assert.ok(primary.every(muscle => !secondary.includes(muscle)), name)
    assert.ok(actions.length > 0 && actions.every(action => Object.hasOwn(jointActionLabels, action)), name)
    assert.ok(gear.length > 0 && gear.every(item => equipment.includes(item)), name)
    assert.ok(howTo.trim() && mistakes.length && mistakes.every(mistake => mistake.trim()), name)
    assert.ok(categorySources[category].trim(), name)
  }

  for (const category of Object.keys(categorySources)) {
    assert.ok(exerciseLibrary.some(exercise => exercise.category === category), category)
  }
})

test('search uses aliases and combines secondary muscles, equipment, and joint action filters', () => {
  const result = searchExercises('  DUMBBELL  BENCH ', {
    muscle: 'Triceps',
    equipment: 'Bench',
    action: 'shoulderHorizontalAdduction',
  })
  assert.deepEqual(result.map(exercise => exercise.name), ['Dumbbell bench press'])
  assert.equal(searchExercises('RDL')[0]?.name, 'Romanian deadlift')
  assert.deepEqual(searchExercises('RDL', { action: 'elbowExtension' }), [])
  assert.equal(findExercise('My custom lift'), undefined)
})

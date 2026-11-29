import assert from 'node:assert/strict'
import test from 'node:test'
import { actionById, actionHref, anatomyReturnHref, exerciseHref, groupHref, muscleHref, searchMuscles } from '../src/anatomy/reference.ts'
import { exerciseByName } from '../src/exercises/query.ts'
import { muscles } from '../src/anatomy/muscles.ts'
import { principles } from '../src/training/principles.ts'
import {
  catalogExercise, principleById, principleHref, searchPrinciples, searchSplits,
  splitById, splitHref, splitsFocusingOnGroup, splitsUsingExercise, trainingReturnHref,
} from '../src/training/reference.ts'
import { splits, weeklyFrequency } from '../src/training/splits.ts'

const groups = new Set(muscles.map(muscle => muscle.group))

test('split IDs, example weeks, frequency and reverse links are consistent', () => {
  assert.equal(new Set(splits.map(item => item.id)).size, splits.length)
  for (const split of splits) {
    assert.match(split.id, /^[a-z0-9-]+$/)
    assert.equal(trainingReturnHref(splitHref(split.id)), splitHref(split.id))
    const sessions = Object.entries(split.layout)
    assert.equal(sessions.length, split.daysPerWeek, split.id)
    for (const [number, day] of sessions) {
      assert.match(number, /^[1-7]$/)
      assert.ok(day.groups.length)
      assert.equal(new Set(day.groups).size, day.groups.length)
      assert.ok(day.exercises.length >= 3 && day.exercises.length <= 5)
      assert.equal(new Set(day.exercises).size, day.exercises.length)
      const trainedGroups = day.exercises.flatMap(name => {
        const exercise = catalogExercise(name)
        assert.ok(exercise, name)
        return [...exercise.primary, ...exercise.secondary]
      })
      for (const group of day.groups) {
        assert.ok(trainedGroups.includes(group), split.id + ': ' + group)
        assert.ok(searchMuscles('', group, '').length, group)
        assert.ok(groups.has(group), group)
        assert.ok(splitsFocusingOnGroup(group).includes(split))
      }
      for (const name of day.exercises) {
        const exercise = catalogExercise(name)
        assert.ok(exercise, name)
        assert.equal(exerciseByName(decodeURIComponent(exerciseHref(exercise).split('/').at(-1)!)), exercise)
        assert.ok(splitsUsingExercise(name).includes(split))
      }
    }
    const frequency = weeklyFrequency(split)
    for (const group of groups) {
      assert.equal(frequency.get(group) ?? 0, sessions.filter(([, day]) => day.groups.includes(group)).length)
    }
  }
})

test('principle IDs are unique and every related reference resolves', () => {
  assert.equal(new Set(principles.map(item => item.id)).size, principles.length)
  const linkedPrinciples = new Set<string>()
  for (const item of principles) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert.equal(trainingReturnHref(principleHref(item.id)), principleHref(item.id))
    assert.ok(item.related.principles.length)
    for (const id of item.related.principles) {
      assert.notEqual(id, item.id)
      assert.ok(principleById(id), id)
      linkedPrinciples.add(id)
    }
    for (const references of Object.values(item.related)) {
      assert.equal(new Set(references).size, references.length, item.id)
    }
    for (const id of item.related.splits ?? []) {
      assert.ok(splitById(id), id)
    }
    for (const id of item.related.exercises ?? []) assert.ok(catalogExercise(id), id)
    for (const id of item.related.groups ?? []) assert.ok(groups.has(id), id)
    for (const id of item.related.actions ?? []) assert.ok(actionById(id), id)
  }
  assert.equal(linkedPrinciples.size, principles.length)
})

test('search matches aliases and split day filters together', () => {
  assert.deepEqual(searchSplits('  pPl  ', '6').map(item => item.id), ['ppl-6'])
  assert.deepEqual(searchSplits('bro split', '3'), [])
  assert.deepEqual(searchSplits('bro split', '5').map(item => item.id), ['body-part-5'])
  assert.ok(searchSplits('Push / pull / legs · 6 days', '').some(item => item.id === 'ppl-6'))
  assert.deepEqual(searchPrinciples(' RIR ').map(item => item.id), ['intensity'])
  assert.equal(trainingReturnHref('#/training/splits/missing'), undefined)
  assert.equal(trainingReturnHref('https://example.com/#/training/splits/ppl-6'), undefined)
})

test('cross-links preserve valid Training origins through Anatomy and Exercise Library', () => {
  const fromSplit = splitHref('full-body-2')
  const fromPrinciple = principleHref('exercise-selection')
  const group = groupHref('chest', fromSplit)
  const muscle = muscleHref('pectoralis-sternocostal', 'chest', fromSplit)
  const action = actionHref('elbowFlexion', fromPrinciple)
  const fromParam = (hash: string) => new URLSearchParams(hash.split('?')[1]).get('from')
  assert.equal(trainingReturnHref(fromParam(group)), fromSplit)
  assert.equal(anatomyReturnHref(muscle), muscle)
  assert.equal(anatomyReturnHref(action), action)
  const exercise = catalogExercise('Bicep curl')
  assert.ok(exercise)
  assert.equal(anatomyReturnHref(fromParam(exerciseHref(exercise, action))), action)
  assert.equal(anatomyReturnHref(actionHref('elbowFlexion', '#/training/splits/missing')), actionHref('elbowFlexion'))
})

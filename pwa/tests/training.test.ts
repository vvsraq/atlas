import assert from 'node:assert/strict'
import test from 'node:test'
import { actionById } from '../src/anatomy/reference.ts'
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
      for (const group of day.groups) {
        assert.ok(groups.has(group), group)
        assert.ok(splitsFocusingOnGroup(group).includes(split))
      }
      for (const name of day.exercises) {
        assert.ok(catalogExercise(name), name)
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
    for (const id of item.related.splits ?? []) assert.ok(splitById(id), id)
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
  assert.deepEqual(searchPrinciples(' RIR ').map(item => item.id), ['intensity'])
  assert.equal(trainingReturnHref('#/training/splits/missing'), undefined)
  assert.equal(trainingReturnHref('https://example.com/#/training/splits/ppl-6'), undefined)
})

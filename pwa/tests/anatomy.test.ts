import assert from 'node:assert/strict'
import test from 'node:test'
import { muscles, regions } from '../src/anatomy/muscles.ts'
import {
  actionById, actionHref, anatomyActions, anatomyReturnHref, exerciseHref, exercisesForAction, exercisesForGroup,
  exercisesForMuscle, groupHref, muscleById, muscleHref, musclesForAction, musclesForExercise,
  libraryReturnHref, searchActions, searchMuscles, withOrigin,
} from '../src/anatomy/reference.ts'
import { exerciseCatalog, muscleLabels } from '../src/exercises/catalog.ts'
import { exerciseByName } from '../src/exercises/query.ts'
import { splitById, splitHref, splitsUsingExercise } from '../src/training/reference.ts'
import { jointActionLabels } from '../src/jointActions.ts'

test('muscles have unique route ids, complete anatomy, and valid groups and actions', () => {
  assert.equal(new Set(muscles.map(muscle => muscle.id)).size, muscles.length)
  assert.equal(new Set(muscles.map(muscle => muscle.name)).size, muscles.length)
  assert.deepEqual([...new Set(muscles.map(muscle => muscle.group))].sort(), Object.keys(muscleLabels).sort())
  for (const muscle of muscles) {
    assert.match(muscle.id, /^[a-z]+(?:-[a-z]+)*$/)
    assert.equal(muscleById(muscleHref(muscle.id).split('/').at(-1)!), muscle)
    assert.ok(regions.includes(muscle.region))
    assert.ok(muscle.aliases.length && muscle.aliases.every(Boolean), muscle.name)
    assert.ok(muscle.location && muscle.origin && muscle.insertion && muscle.functions, muscle.name)
    assert.ok(muscle.notes.length >= 2 && muscle.notes.every(Boolean), muscle.name)
    assert.equal(new Set(muscle.actions).size, muscle.actions.length)
    for (const action of muscle.actions) {
      assert.ok(actionById(action), action)
      assert.ok(musclesForAction(action).includes(muscle))
    }
    const exercises = exercisesForMuscle(muscle)
    assert.ok(exercises.length, muscle.name)
    for (const exercise of exercises) assert.ok(musclesForExercise(exercise).includes(muscle))
  }
})

test('all Coverage actions have a detail, linked muscles, and linked exercises', () => {
  assert.deepEqual(anatomyActions.map(action => action.id).sort(), Object.keys(jointActionLabels).sort())
  for (const action of anatomyActions) {
    assert.equal(actionById(actionHref(action.id).split('/').at(-1)!), action)
    assert.ok(action.definition && action.joint && action.plane && action.example, action.name)
    assert.ok(musclesForAction(action.id).length, action.name)
    assert.ok(exercisesForAction(action.id).length, action.name)
  }
  for (const exercise of exerciseCatalog) {
    assert.equal(exerciseByName(decodeURIComponent(exerciseHref(exercise).split('/').at(-1)!)), exercise)
    for (const action of exercise.actions) assert.ok(exercisesForAction(action).includes(exercise))
    for (const muscle of musclesForExercise(exercise)) assert.ok(exercisesForMuscle(muscle).includes(exercise))
    for (const group of [...exercise.primary, ...exercise.secondary]) {
      assert.ok(searchMuscles('', group, '').length, groupHref(group))
      assert.ok(exercisesForGroup(group).includes(exercise))
    }
  }
})

test('search supports aliases and group labels with region and joint filters', () => {
  assert.deepEqual(searchMuscles('front delt', 'shoulders', 'Shoulder').map(item => item.id), ['deltoid-anterior'])
  assert.equal(searchMuscles('front delt', 'shoulders', 'Forearm').length, 0)
  assert.ok(searchMuscles('upper back', '', 'Back').some(item => item.id === 'rhomboid-major'))
  assert.deepEqual(searchMuscles('iliopsoas', '', 'Hip').map(item => item.id), ['iliacus', 'psoas-major'])
  assert.deepEqual(searchActions('extension', 'Wrist').map(item => item.id), ['wristExtension'])
})


test('related exercises distinguish muscle-specific movement and stabilization', () => {
  const examples = {
    'pectoralis-clavicular': ['Incline bench press', 'Squat'],
    'serratus-anterior': ['Supine dumbbell punch', 'Cable wood chop'],
    'transversus-abdominis': ['Plank', 'Hanging knee raise'],
    'gluteus-minimus': ['Cable hip abduction', 'Clamshell'],
    'psoas-major': ['Hanging knee raise', 'Dragon flag'],
    'deltoid-posterior': ['Rear delt fly', 'Arnold press'],
    'trapezius-lower': ['Scapular pull-up', 'Suitcase carry'],
  }
  for (const [id, [related, unrelated]] of Object.entries(examples)) {
    const links = exercisesForMuscle(muscleById(id)!).map(exercise => exercise.name)
    assert.ok(links.includes(related), related)
    assert.ok(!links.includes(unrelated), unrelated)
  }
})

test('exercise return links round-trip to known Anatomy details', () => {
  const exercise = exerciseByName('Dumbbell bench press')!
  const origins = [muscleHref('pectoralis-clavicular', 'chest'), actionHref('elbowExtension')]
  for (const origin of origins) {
    const [, query] = exerciseHref(exercise, origin).split('?')
    assert.equal(anatomyReturnHref(new URLSearchParams(query).get('from')), origin)
  }
  assert.equal(anatomyReturnHref('#/anatomy/muscles/missing'), undefined)
  assert.equal(anatomyReturnHref(muscleHref('pectoralis-clavicular') + '?group=bad'), muscleHref('pectoralis-clavicular'))
})

test('every Anatomy detail link resolves to its original record after URL parsing', () => {
  function detailId(href: string) {
    const url = new URL(href, 'https://atlas.invalid/atlas/')
    return decodeURIComponent(url.hash.split('?')[0].split('/').at(-1)!)
  }

  for (const muscle of muscles) {
    assert.equal(muscleById(detailId(muscleHref(muscle.id, muscle.group))), muscle)
    for (const exercise of exercisesForMuscle(muscle)) {
      assert.equal(exerciseByName(detailId(exerciseHref(exercise, muscleHref(muscle.id)))), exercise)
    }
  }
  for (const action of anatomyActions) {
    assert.equal(actionById(detailId(actionHref(action.id))), action)
    for (const exercise of exercisesForAction(action.id)) {
      assert.equal(exerciseByName(detailId(exerciseHref(exercise, actionHref(action.id)))), exercise)
    }
  }
})

test('Library routes are unique and every cross-link resolves with a valid return route', () => {
  const origins = new Set<string>()
  for (const exercise of exerciseCatalog) {
    const origin = exerciseHref(exercise)
    assert.ok(!origins.has(origin), origin)
    origins.add(origin)
    assert.ok(exercise.primary.length > 0, origin)
    const check = (href: string) => {
      const url = new URL(href, 'https://atlas.invalid/atlas/')
      const [path, query] = url.hash.split('?')
      const params = new URLSearchParams(query)
      assert.equal(libraryReturnHref(params.get('from')), origin)
      return [path.split('/').at(-1), params] as const
    }
    for (const group of [...exercise.primary, ...exercise.secondary]) {
      const [, params] = check(groupHref(group, origin))
      assert.ok(searchMuscles('', group, '').length, group)
      assert.equal(params.get('group'), group)
    }
    for (const muscle of musclesForExercise(exercise)) {
      const [id] = check(muscleHref(muscle.id, '', origin))
      assert.equal(muscleById(id!), muscle)
      assert.ok(exercisesForMuscle(muscle).includes(exercise))
    }
    for (const action of exercise.actions) {
      const [id] = check(actionHref(action, origin))
      assert.equal(actionById(id!)?.id, action)
      assert.ok(exercisesForAction(action).includes(exercise))
    }
    for (const split of splitsUsingExercise(exercise.name)) {
      const [id] = check(withOrigin(splitHref(split.id), origin))
      assert.equal(splitById(id!), split)
    }
  }
  for (const invalid of ['#/library/%ZZ', '#/library/missing', '#/library/Bench%20press/extra', 'https://other.invalid/#/library/Bench%20press']) {
    assert.equal(libraryReturnHref(invalid), undefined)
  }
})

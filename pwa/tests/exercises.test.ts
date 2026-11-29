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

test('equipment names in aliases agree with the exercise equipment', () => {
  const equipmentTerms = {
    barbell: /\b(barbell|ez bar|straight bar|hex bar|trap bar)\b/,
    dumbbell: /\b(dumbbell|dumbbells|db)\b|^dbinclinepress$/,
    cable: /\bcable\b|^cable/,
    machine: /\b(machine|smith|plate loaded)\b/,
    bodyweight: /\b(bodyweight|body weight)\b/,
    kettlebell: /\b(kettlebell|kb)\b|^kettlebell/,
    band: /\b(resistance band|band|banded)\b|^band/,
  }

  for (const exercise of exerciseCatalog) {
    for (const alias of exercise.aliases) {
      for (const [equipment, pattern] of Object.entries(equipmentTerms)) {
        if (pattern.test(exerciseKey(alias))) assert.equal(exercise.equipment, equipment, alias)
      }
    }
  }
})

test('audited variant names resolve to their matching equipment', () => {
  const variants = {
    'Dumbbell bench press': 'dumbbell',
    'Dumbbell shoulder press': 'dumbbell',
    'Dumbbell row': 'dumbbell',
    'Dumbbell Romanian deadlift': 'dumbbell',
    'Cable row': 'cable',
    'Seated row': 'cable',
    'Cable lateral raise': 'cable',
    'Barbell curl': 'barbell',
    'Front squat': 'barbell',
    'Goblet squat': 'kettlebell',
    'Glute bridge': 'bodyweight',
  }
  for (const [name, equipment] of Object.entries(variants)) {
    assert.equal(exerciseByName(name)?.equipment, equipment, name)
  }
  assert.equal(exerciseByName('Dumbbell bench press')?.name, 'Dumbbell bench press')
  assert.ok(!exerciseByName('Bench press')?.aliases.includes('Dumbbell bench press'))
})

test('saved dumbbell bench press sets still count in Coverage', () => {
  const day = '2026-01-07'
  const { movements, untagged } = getJointActionCoverage([workout(day, 'Dumbbell bench press')], day)
  assert.equal(untagged, 0)
  assert.deepEqual(movements.map(([action, sets]) => [action, sets[0].set.exercise]), [
    ['elbowExtension', 'Dumbbell bench press'],
    ['shoulderHorizontalAdduction', 'Dumbbell bench press'],
  ])
})


test('legacy journal exercise names still resolve and count for the corrected catalog entry', () => {
  const day = '2026-01-07'
  const legacy = [
    ['Dumbbell bench press', 'Dumbbell bench press', 'dumbbell'],
    ['Dumbbell shoulder press', 'Elbows-out shoulder press', 'dumbbell'],
    ['Dumbbell row', 'Elbows-tucked row', 'dumbbell'],
    ['Dumbbell Romanian deadlift', 'Dumbbell Romanian deadlift', 'dumbbell'],
    ['Cable row', 'Seated cable row', 'cable'],
    ['Seated row', 'Seated cable row', 'cable'],
    ['Cable lateral raise', 'Cable lateral raise', 'cable'],
    ['Barbell curl', 'Barbell curl', 'barbell'],
    ['Front squat', 'Front squat', 'barbell'],
    ['Goblet squat', 'Kettlebell goblet squat', 'kettlebell'],
    ['Glute bridge', 'Glute bridge', 'bodyweight'],
  ]
  for (const [savedName, canonical, equipment] of legacy) {
    const exercise = exerciseByName(savedName)
    assert.equal(exercise?.name, canonical, savedName)
    assert.equal(exercise.equipment, equipment, savedName)
    const coverage = getJointActionCoverage([workout(day, savedName)], day)
    assert.equal(coverage.untagged, 0, savedName)
    assert.deepEqual(coverage.movements.map(([action]) => action).sort(), [...exercise.actions].sort(), savedName)
    assert.ok(coverage.movements.every(([, sets]) => sets[0].set.exercise === savedName), savedName)
  }
})


test('ported alternate labels retain the existing entry and its Coverage actions', () => {
  const day = '2026-01-07'
  const equivalents = [
    ['Ab wheel rollout', 'Ab wheel'],
    ['Band triceps pushdown', 'Band pushdown'],
    ['Banded clamshell', 'Clamshell'],
    ['Bayesian cable curl', 'Bayesian curl'],
    ['Cable face pull', 'Face pull'],
    ['Chest-supported dumbbell row', 'Chest-supported row'],
    ['Chest-supported machine row', 'Machine row'],
    ['Dumbbell lateral lunge', 'Lateral lunge'],
    ['Dumbbell preacher curl', 'Preacher curl'],
    ['Dumbbell reverse fly', 'Rear delt fly'],
    ['Dumbbell step-up', 'Step-up'],
    ['Dumbbell triceps kickback', 'Kickback'],
    ['Dumbbell wrist curl', 'Wrist curl'],
    ['Hip-focused back extension', 'Back extension'],
    ['Incline barbell bench press', 'Incline bench press'],
    ['Incline dumbbell press', 'Dumbbell incline press'],
    ['Lying EZ-bar triceps extension', 'Skull crusher'],
    ['Machine hip abduction', 'Hip abduction'],
    ['Machine hip adduction', 'Hip adduction'],
    ['Overhead cable triceps extension', 'Cable overhead triceps extension'],
    ['Overhead dumbbell triceps extension', 'Overhead triceps extension'],
    ['Pec deck fly', 'Pec deck'],
    ['Resistance band chest press', 'Band press'],
    ['Resistance band curl', 'Band curl'],
    ['Resistance band good morning', 'Band good morning'],
    ['Resistance band row', 'Band row'],
    ['Reverse dumbbell wrist curl', 'Reverse wrist curl'],
    ['Rope triceps pushdown', 'Rope pushdown'],
    ['Seated dumbbell shoulder press', 'Elbows-out shoulder press'],
    ['Standing cable hip abduction', 'Cable hip abduction'],
    ['Standing cable hip adduction', 'Cable hip adduction'],
    ['Standing landmine press', 'Landmine press'],
    ['Standing single-leg curl', 'Standing leg curl'],
    ['Straight-arm cable pulldown', 'Straight-arm pulldown'],
    ['Wall tibialis raise', 'Tibialis raise'],
  ]
  for (const [alias, name] of equivalents) {
    assert.equal(exerciseByName(alias)?.name, name, alias)
    const coverage = getJointActionCoverage([workout(day, alias)], day)
    assert.equal(coverage.untagged, 0, alias)
    assert.deepEqual(coverage.movements.map(([action]) => action).sort(), [...exerciseByName(name)!.actions].sort(), alias)
  }
})


test('distinct exercises from the port remain separate catalog entries', () => {
  const names = [
    'Band leg extension', 'Band-assisted pull-up', 'Prone band leg curl',
    'Resistance band Pallof press', 'Resistance band fly', 'Resistance band lateral raise',
    'Resistance band overhead press', 'Barbell reverse wrist curl', 'Barbell wrist curl',
    'Half-kneeling landmine press', 'Plate front raise', 'T-bar row',
    'Cable lift', 'Cable reverse curl', 'Cable shrug',
    'Close-grip lat pulldown', 'Rope hammer curl', 'Single-arm cable chest press',
    'Single-arm cable pushdown', 'Underhand lat pulldown', 'Wide-grip lat pulldown',
    'Captain’s chair knee raise', 'Reverse pec deck', 'Single-leg extension',
    'Suitcase march', 'Decline dumbbell press', 'Dumbbell calf raise',
    'Dumbbell deadlift', 'Dumbbell floor press', 'Dumbbell glute bridge',
    'Dumbbell hip thrust', 'Dumbbell reverse lunge', 'Dumbbell split squat',
    'Dumbbell squat', 'Chest-supported rear-delt row', 'Kickstand Romanian deadlift',
    'Neutral-grip dumbbell shoulder press', 'Seated medicine ball rotation', 'Side-lying lateral raise',
    'Supine dumbbell punch', 'Bent-knee side plank', 'Decline push-up',
    'Heel tap dead bug', 'High plank', 'Hollow body hold',
    'Incline push-up', 'Knee push-up', 'Lying bent-knee raise',
    'Plank shoulder tap', 'Scapular pull-up', 'Side-lying hip abduction',
    'Side-lying hip adduction', 'Single-leg calf raise', 'Split squat',
    'Stability ball crunch', 'Stability ball leg curl', 'Stability ball rollout',
    'Suspension row', 'Wall sit to stand',
  ]
  for (const name of names) assert.equal(exerciseByName(name)?.name, name)
})

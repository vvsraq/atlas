import { exerciseCatalog, exerciseKey, muscleLabels } from '../exercises/catalog.ts'
import type { Exercise, Muscle } from '../exercises/types.ts'
import { jointActionLabels, type JointAction } from '../jointActions.ts'
import { actionReference } from './actions.ts'
import { muscles, type MuscleEntry, type Region } from './muscles.ts'

export const anatomyDisclaimer = 'Anatomy is for general education. It is not medical advice.'

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name)
const sortedMuscles = [...muscles].sort(byName)
const sortedExercises = [...exerciseCatalog].sort(byName)

export const anatomyActions = (Object.keys(actionReference) as JointAction[])
  .map(id => ({ id, name: jointActionLabels[id], ...actionReference[id] }))
  .sort(byName)

export const muscleById = (id: string) => muscles.find(muscle => muscle.id === id)
export const actionById = (id: string) => anatomyActions.find(action => action.id === id)

export function searchMuscles(query: string, group: Muscle | '', region: Region | '') {
  const key = exerciseKey(query)
  return sortedMuscles.filter(muscle =>
    (!group || muscle.group === group) &&
    (!region || muscle.region === region) &&
    [muscle.name, ...muscle.aliases, muscleLabels[muscle.group], muscle.region]
      .some(field => exerciseKey(field).includes(key)),
  )
}

export function searchActions(query: string, joint: string) {
  const key = exerciseKey(query)
  return anatomyActions.filter(action =>
    (!joint || action.joint === joint) &&
    [action.name, action.joint, action.definition]
      .some(field => exerciseKey(field).includes(key)),
  )
}

export const musclesForAction = (action: JointAction) =>
  sortedMuscles.filter(muscle => muscle.actions.includes(action))

export const exercisesForAction = (action: JointAction) =>
  sortedExercises.filter(exercise => exercise.actions.includes(action))

function hasGroup(exercise: Exercise, group: Muscle) {
  return exercise.primary.includes(group) || exercise.secondary.includes(group)
}

function matchesMuscle(exercise: Exercise, muscle: MuscleEntry) {
  return hasGroup(exercise, muscle.group) &&
    muscle.actions.some(action => exercise.actions.includes(action))
}

export const musclesForExercise = (exercise: Exercise) =>
  sortedMuscles.filter(muscle => matchesMuscle(exercise, muscle))

export const exercisesForMuscle = (muscle: MuscleEntry) =>
  sortedExercises.filter(exercise => matchesMuscle(exercise, muscle))

export const exercisesForGroup = (group: Muscle) =>
  sortedExercises.filter(exercise => hasGroup(exercise, group))

const groupSearch = (group: Muscle | '') => group ? '?group=' + group : ''
export const muscleHref = (id: string, group: Muscle | '' = '') => '#/anatomy/muscles/' + id + groupSearch(group)
export const actionHref = (id: JointAction) => '#/anatomy/actions/' + id
export const groupHref = (group: Muscle | '') => '#/anatomy/muscles' + groupSearch(group)
export const exerciseHref = (exercise: Exercise) => '#/library/' + encodeURIComponent(exercise.name)

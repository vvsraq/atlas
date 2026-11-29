import { exerciseCatalog, exerciseKey, muscleLabels } from '../exercises/catalog.ts'
import { exerciseByName } from '../exercises/query.ts'
import type { Exercise, Muscle } from '../exercises/types.ts'
import { jointActionLabels, type JointAction } from '../jointActions.ts'
import { actionReference } from './actions.ts'
import { muscles, type MuscleEntry, type Region } from './muscles.ts'
import { trainingReturnHref } from '../training/reference.ts'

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

// Coverage tags describe the whole exercise. These exceptions distinguish
// particular muscles that share a group or contribute through bracing.
const specificExercises: Record<string, readonly string[]> = {
  'pectoralis-minor': ['Push-up plus', 'Supine dumbbell punch'],
  'serratus-anterior': ['Push-up plus', 'Supine dumbbell punch'],
  'transversus-abdominis': ['Dead bug', 'High plank', 'Plank', 'Side plank', 'Suitcase carry', 'Suitcase march'],
  'piriformis': ['Clamshell', 'Fire hydrant'],
  'sartorius': ['Mountain climber', 'Standing leg curl'],
}
const indirectExercises: Record<string, readonly string[]> = {
  'deltoid-posterior': ['Arnold press'],
  'infraspinatus': ['Arnold press'],
  'teres-minor': ['Arnold press'],
  'gluteus-minimus': ['Clamshell'],
  'tensor-fasciae-latae': ['Clamshell'],
  'psoas-major': ['Dead bug', 'Dragon flag', 'Reverse crunch'],
  iliacus: ['Dead bug', 'Dragon flag', 'Reverse crunch'],
  'trapezius-lower': ['Farmer carry', 'Suitcase carry'],
}

function matchesMuscle(exercise: Exercise, muscle: MuscleEntry) {
  const specific = specificExercises[muscle.id]
  if (specific) return specific.includes(exercise.name)
  return hasGroup(exercise, muscle.group) &&
    muscle.actions.some(action => exercise.actions.includes(action)) &&
    !indirectExercises[muscle.id]?.includes(exercise.name)
}

export const musclesForExercise = (exercise: Exercise) =>
  sortedMuscles.filter(muscle => matchesMuscle(exercise, muscle))

export const exercisesForMuscle = (muscle: MuscleEntry) =>
  sortedExercises.filter(exercise => matchesMuscle(exercise, muscle))

export const exercisesForGroup = (group: Muscle) =>
  sortedExercises.filter(exercise => hasGroup(exercise, group))

const groupSearch = (group: Muscle | '') => group ? '?group=' + group : ''
export function withOrigin(href: string, from?: string) {
  return from ? href + (href.includes('?') ? '&' : '?') + new URLSearchParams({ from }) : href
}

export const muscleHref = (id: string, group: Muscle | '' = '', from?: string) =>
  withOrigin('#/anatomy/muscles/' + id + groupSearch(group), from)
export const actionHref = (id: JointAction, from?: string) => withOrigin('#/anatomy/actions/' + id, from)
export const groupHref = (group: Muscle | '', from?: string) => withOrigin('#/anatomy/muscles' + groupSearch(group), from)
export const exerciseHref = (exercise: Exercise, from?: string) =>
  withOrigin('#/library/' + encodeURIComponent(exercise.name), from)

export function anatomyReturnHref(from: string | null) {
  if (!from) return undefined
  const [path, search] = from.split('?')
  const [hash, screen, tab, id, ...extra] = path.split('/')
  if (hash !== '#' || screen !== 'anatomy' || !id || extra.length) return undefined
  const action = tab === 'actions' ? actionById(id) : undefined
  const params = new URLSearchParams(search)
  const trainingBack = trainingReturnHref(params.get('from'))
  if (action) return actionHref(action.id, trainingBack)
  if (tab === 'muscles' && muscleById(id)) {
    const group = params.get('group') ?? ''
    return muscleHref(id, Object.hasOwn(muscleLabels, group) ? group as Muscle : '', trainingBack)
  }
  return undefined
}

export function libraryReturnHref(from: string | null) {
  const match = from?.match(/^#\/library\/([^/?#]+)$/)
  if (!match) return undefined
  try {
    const exercise = exerciseByName(decodeURIComponent(match[1]))
    return exercise ? exerciseHref(exercise) : undefined
  } catch {
    return undefined
  }
}

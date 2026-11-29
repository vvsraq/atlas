import { jointActionLabels, type JointAction } from '../jointActions.ts'
import {
  equipmentLabels,
  exerciseCatalog,
  exerciseKey,
  muscleLabels,
  type Equipment,
  type Exercise,
  type Muscle,
} from './catalog.ts'

export type ExerciseFilters = {
  query: string
  muscle: Muscle | ''
  equipment: Equipment | ''
  action: JointAction | ''
  back: boolean
}

const backMuscles: readonly Muscle[] = ['lats', 'upperBack', 'lowerBack', 'traps']

const blankFilters: ExerciseFilters = { query: '', muscle: '', equipment: '', action: '', back: false }

const exerciseIndex = [...exerciseCatalog].sort((a, b) => a.name.localeCompare(b.name)).map(exercise => {
  const groups = [...exercise.primary, ...exercise.secondary]
  return {
    exercise, groups,
    nameKey: exerciseKey(exercise.name),
    aliasKeys: exercise.aliases.map(exerciseKey),
    searchKeys: [
      exercise.name, ...exercise.aliases, equipmentLabels[exercise.equipment],
      ...groups.map(group => muscleLabels[group]),
      ...exercise.actions.map(action => jointActionLabels[action]),
    ].map(exerciseKey),
  }
})
const exerciseLookup = new Map(exerciseIndex.flatMap(({ exercise, nameKey, aliasKeys }) =>
  [nameKey, ...aliasKeys].map(key => [key, exercise] as const),
))

export function filterExercises(filters: Partial<ExerciseFilters> = {}): Exercise[] {
  const { query, muscle, equipment, action, back } = { ...blankFilters, ...filters }
  const key = exerciseKey(query)
  return exerciseIndex.filter(({ exercise, groups, searchKeys }) =>
    // Back is a quick filter for exercises that primarily train the back.
    (!back || exercise.primary.some(group => backMuscles.includes(group))) &&
    (!muscle || groups.includes(muscle)) &&
    (!equipment || exercise.equipment === equipment) &&
    (!action || exercise.actions.includes(action)) &&
    (!key || searchKeys.some(field => field.includes(key))),
  ).map(({ exercise }) => exercise)
}

export function suggestExercises(query: string, limit = 6): Exercise[] {
  const key = exerciseKey(query)
  const scored = exerciseIndex.flatMap(({ exercise, nameKey, aliasKeys }) => {
    if (!key) return [{ exercise, score: 1 }]
    if (nameKey.startsWith(key)) return [{ exercise, score: 5 }]
    if (aliasKeys.some(alias => alias.startsWith(key))) return [{ exercise, score: 4 }]
    if (nameKey.includes(key)) return [{ exercise, score: 3 }]
    if (aliasKeys.some(alias => alias.includes(key))) return [{ exercise, score: 2 }]
    return []
  })
  scored.sort((a, b) => b.score - a.score || a.exercise.name.localeCompare(b.exercise.name))
  return scored.slice(0, limit).map(item => item.exercise)
}

export function exerciseByName(name: string): Exercise | undefined {
  return exerciseLookup.get(exerciseKey(name))
}

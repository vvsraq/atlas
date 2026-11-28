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
}

const blankFilters: ExerciseFilters = { query: '', muscle: '', equipment: '', action: '' }

export function filterExercises(filters: Partial<ExerciseFilters> = {}): Exercise[] {
  const selected = { ...blankFilters, ...filters }
  const query = exerciseKey(selected.query)
  return exerciseCatalog.filter(exercise => {
    if (selected.muscle && ![...exercise.primary, ...exercise.secondary].includes(selected.muscle)) return false
    if (selected.equipment && exercise.equipment !== selected.equipment) return false
    if (selected.action && !exercise.actions.includes(selected.action)) return false
    if (!query) return true
    const fields = [
      exercise.name,
      ...exercise.aliases,
      equipmentLabels[exercise.equipment],
      ...exercise.primary.map(muscle => muscleLabels[muscle]),
      ...exercise.secondary.map(muscle => muscleLabels[muscle]),
      ...exercise.actions.map(action => jointActionLabels[action]),
    ]
    return fields.some(field => exerciseKey(field).includes(query))
  }).sort((a, b) => a.name.localeCompare(b.name))
}

export function suggestExercises(query: string, limit = 6): Exercise[] {
  const key = exerciseKey(query)
  const scored = exerciseCatalog.flatMap(exercise => {
    const nameKey = exerciseKey(exercise.name)
    const aliasKeys = exercise.aliases.map(exerciseKey)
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
  const key = exerciseKey(name)
  return exerciseCatalog.find(exercise =>
    exerciseKey(exercise.name) === key || exercise.aliases.some(alias => exerciseKey(alias) === key),
  )
}

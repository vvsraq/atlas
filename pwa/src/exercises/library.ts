import { armExercises, coreExercises } from './armsAndCore.ts'
import { lowerBodyExercises } from './lowerBody.ts'
import { pullExercises, pushExercises } from './upperBody.ts'
import { type Equipment, type Exercise, type JointAction, type Muscle } from './types.ts'

export const exerciseLibrary: readonly Exercise[] = [
  ...pushExercises, ...pullExercises, ...armExercises, ...lowerBodyExercises, ...coreExercises,
].sort((first, second) => first.name.localeCompare(second.name))

export function exerciseKey(name: string) {
  return name.trim().toLowerCase().replace(/[-\s]+/g, ' ')
}

const nameIndex = new Map<string, Exercise>()
const searchIndex = exerciseLibrary.map(exercise => {
  const names = [exercise.name, ...exercise.aliases].map(exerciseKey)
  for (const name of names) nameIndex.set(name, exercise)
  return { exercise, names }
})

export function findExercise(name: string) {
  return nameIndex.get(exerciseKey(name))
}

type ExerciseFilters = {
  muscle?: Muscle | ''
  equipment?: Equipment | ''
  action?: JointAction | ''
}

export function searchExercises(query: string, filters: ExerciseFilters = {}) {
  const normalized = exerciseKey(query)
  const words = normalized.split(' ').filter(Boolean)
  const matches = searchIndex.filter(({ exercise, names }) => (
    (!filters.muscle || exercise.primary.includes(filters.muscle) || exercise.secondary.includes(filters.muscle)) &&
    (!filters.equipment || exercise.equipment.includes(filters.equipment)) &&
    (!filters.action || exercise.actions.includes(filters.action)) &&
    (!words.length || names.some(name => words.every(word => name.includes(word))))
  ))

  if (words.length) {
    const rank = (names: string[]) => {
      if (names.includes(normalized)) return 0
      return names.some(name => name.startsWith(normalized)) ? 1 : 2
    }
    matches.sort((first, second) => rank(first.names) - rank(second.names))
  }
  return matches.map(({ exercise }) => exercise)
}

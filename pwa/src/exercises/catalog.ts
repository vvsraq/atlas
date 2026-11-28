import { bandExercises } from './band.ts'
import { barbellExercises } from './barbell.ts'
import { bodyweightExercises } from './bodyweight.ts'
import { cableExercises } from './cable.ts'
import { dumbbellExercises } from './dumbbell.ts'
import { kettlebellExercises } from './kettlebell.ts'
import { machineExercises } from './machine.ts'
import type { Exercise } from './types.ts'

export const exerciseCatalog: readonly Exercise[] = [
  ...barbellExercises,
  ...dumbbellExercises,
  ...cableExercises,
  ...machineExercises,
  ...bodyweightExercises,
  ...kettlebellExercises,
  ...bandExercises,
]

export {
  categoryNotes,
  equipmentLabels,
  exerciseKey,
  libraryDisclaimer,
  muscleLabels,
} from './types.ts'
export type { Equipment, Exercise, Muscle } from './types.ts'

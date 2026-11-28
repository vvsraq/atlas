import { daysOfWeek, type SetRecord, type Workout } from './data.ts'
import { exerciseCatalog, exerciseKey } from './exercises/catalog.ts'

export const jointActionLabels = {
  ankleDorsiflexion: 'Ankle dorsiflexion',
  anklePlantarflexion: 'Ankle plantarflexion',
  elbowExtension: 'Elbow extension',
  elbowFlexion: 'Elbow flexion',
  hipAbduction: 'Hip abduction',
  hipAdduction: 'Hip adduction',
  hipExtension: 'Hip extension',
  hipExternalRotation: 'Hip external rotation',
  hipFlexion: 'Hip flexion',
  kneeExtension: 'Knee extension',
  kneeFlexion: 'Knee flexion',
  scapularDepression: 'Scapular depression',
  scapularElevation: 'Scapular elevation',
  scapularProtraction: 'Scapular protraction',
  scapularRetraction: 'Scapular retraction',
  shoulderAbduction: 'Shoulder abduction',
  shoulderAdduction: 'Shoulder adduction',
  shoulderExtension: 'Shoulder extension',
  shoulderExternalRotation: 'Shoulder external rotation',
  shoulderFlexion: 'Shoulder flexion',
  shoulderHorizontalAbduction: 'Shoulder horizontal abduction',
  shoulderHorizontalAdduction: 'Shoulder horizontal adduction',
  shoulderInternalRotation: 'Shoulder internal rotation',
  trunkExtension: 'Trunk extension',
  trunkFlexion: 'Trunk flexion',
  trunkLateralFlexion: 'Trunk lateral flexion',
  trunkRotation: 'Trunk rotation',
  wristExtension: 'Wrist extension',
  wristFlexion: 'Wrist flexion',
} as const

export type JointAction = keyof typeof jointActionLabels

type LibraryExercise = {
  name: string
  aliases: readonly string[]
  actions: readonly JointAction[]
}

export const exerciseLibrary: readonly LibraryExercise[] = exerciseCatalog.map(({ name, aliases, actions }) => ({
  name,
  aliases,
  actions,
}))

const actionsByExercise = new Map(exerciseLibrary.flatMap(({ name, aliases, actions }) =>
  [name, ...aliases].map(alias => [exerciseKey(alias), actions] as const),
))

export type CoveredSet = {
  workout: Pick<Workout, 'id' | 'day' | 'name'>
  set: SetRecord
  number: number
}

export function getJointActionCoverage(finishedWorkouts: readonly Workout[], day: string) {
  const week = daysOfWeek(day)
  const byAction = new Map<JointAction, CoveredSet[]>()
  let untagged = 0

  for (const workout of finishedWorkouts) {
    if (!week.includes(workout.day)) continue
    workout.sets.forEach((set, index) => {
      const actions = actionsByExercise.get(exerciseKey(set.exercise))
      if (!actions) {
        untagged++
        return
      }

      for (const action of actions) {
        const coveredSet = { workout, set, number: index + 1 }
        const sets = byAction.get(action)
        if (sets) sets.push(coveredSet)
        else byAction.set(action, [coveredSet])
      }
    })
  }

  const movements = [...byAction].sort(([a], [b]) =>
    jointActionLabels[a].localeCompare(jointActionLabels[b]),
  )
  return { week, movements, untagged }
}

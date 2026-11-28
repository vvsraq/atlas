import { daysOfWeek, type SetRecord, type Workout } from './data.ts'
import { findExercise } from './exercises/library.ts'
import { jointActionLabels, type JointAction } from './exercises/types.ts'

export { exerciseLibrary } from './exercises/library.ts'
export { jointActionLabels, type JointAction } from './exercises/types.ts'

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
      const actions = findExercise(set.exercise)?.actions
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

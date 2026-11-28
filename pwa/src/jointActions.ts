import { daysOfWeek, type SetRecord, type Workout } from './data.ts'

export const jointActionLabels = {
  elbowFlexion: 'Elbow flexion',
  elbowExtension: 'Elbow extension',
  hipExtension: 'Hip extension',
  kneeExtension: 'Knee extension',
  kneeFlexion: 'Knee flexion',
  anklePlantarflexion: 'Ankle plantarflexion',
  shoulderAdduction: 'Shoulder adduction',
  shoulderExtension: 'Shoulder extension',
  shoulderAbduction: 'Shoulder abduction',
  shoulderHorizontalAdduction: 'Shoulder horizontal adduction',
  shoulderHorizontalAbduction: 'Shoulder horizontal abduction',
  scapularRetraction: 'Scapular retraction',
} as const

export type JointAction = keyof typeof jointActionLabels

type LibraryExercise = {
  name: string
  aliases: readonly string[]
  actions: readonly JointAction[]
}

export const exerciseLibrary: readonly LibraryExercise[] = [
  { name: 'Bench press', aliases: ['Barbell bench press', 'Dumbbell bench press', 'Flat bench press'], actions: ['shoulderHorizontalAdduction', 'elbowExtension'] },
  { name: 'Push-up', aliases: ['Pushup', 'Pushups', 'Push-ups'], actions: ['shoulderHorizontalAdduction', 'elbowExtension'] },
  { name: 'Overhead press', aliases: ['Shoulder press', 'Dumbbell shoulder press', 'Military press'], actions: ['elbowExtension'] },
  { name: 'Elbows-out shoulder press', aliases: ['Shoulder press (elbows out)'], actions: ['shoulderAbduction', 'elbowExtension'] },
  { name: 'Lateral raise', aliases: ['Dumbbell lateral raise', 'Cable lateral raise'], actions: ['shoulderAbduction'] },
  { name: 'Lat pulldown', aliases: ['Lat pull-down', 'Pulldown'], actions: ['shoulderAdduction', 'elbowFlexion'] },
  { name: 'Pull-up', aliases: ['Pullup', 'Pullups', 'Pull-ups'], actions: ['shoulderAdduction', 'elbowFlexion'] },
  { name: 'Row', aliases: ['Cable row', 'Seated row', 'Dumbbell row', 'Barbell row'], actions: ['elbowFlexion'] },
  { name: 'Seated cable row', aliases: [], actions: ['scapularRetraction', 'elbowFlexion'] },
  { name: 'Elbows-tucked row', aliases: ['Row (elbows tucked)'], actions: ['shoulderExtension', 'elbowFlexion'] },
  { name: 'Elbows-out row', aliases: ['Row (elbows out)'], actions: ['shoulderHorizontalAbduction', 'elbowFlexion'] },
  { name: 'Bicep curl', aliases: ['Biceps curl', 'Dumbbell curl', 'Barbell curl'], actions: ['elbowFlexion'] },
  { name: 'Triceps pushdown', aliases: ['Tricep pushdown', 'Triceps pressdown', 'Triceps extension'], actions: ['elbowExtension'] },
  { name: 'Squat', aliases: ['Squats', 'Barbell squat', 'Back squat', 'Front squat', 'Goblet squat'], actions: ['hipExtension', 'kneeExtension'] },
  { name: 'Romanian deadlift', aliases: ['RDL', 'Barbell Romanian deadlift', 'Dumbbell Romanian deadlift'], actions: ['hipExtension'] },
  { name: 'Deadlift', aliases: ['Deadlifts', 'Conventional deadlift', 'Barbell deadlift'], actions: ['hipExtension', 'kneeExtension'] },
  { name: 'Lunge', aliases: ['Lunges', 'Forward lunge', 'Reverse lunge', 'Walking lunge'], actions: ['hipExtension', 'kneeExtension'] },
  { name: 'Hip thrust', aliases: ['Barbell hip thrust', 'Glute bridge'], actions: ['hipExtension'] },
  { name: 'Leg extension', aliases: ['Seated leg extension'], actions: ['kneeExtension'] },
  { name: 'Leg curl', aliases: ['Hamstring curl', 'Seated leg curl', 'Lying leg curl'], actions: ['kneeFlexion'] },
  { name: 'Calf raise', aliases: ['Standing calf raise', 'Seated calf raise'], actions: ['anklePlantarflexion'] },
]

const exerciseKey = (name: string) => name.trim().toLowerCase().replace(/[-\s]+/g, ' ')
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

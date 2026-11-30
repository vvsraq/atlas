import { daysOfWeek, shiftDay, type Workout } from './data.ts'
import { exerciseByName } from './exercises/query.ts'
import type { Muscle } from './exercises/types.ts'

export function weeklyTraining(workouts: readonly Workout[], day: string) {
  const dates = daysOfWeek(day)
  const volume = dates.map(date => workouts.filter(workout => workout.day === date).reduce(
    (total, workout) => total + workout.sets.reduce((sum, set) => sum + set.reps * set.weight, 0), 0))
  const primary = new Set<Muscle>()
  const secondary = new Set<Muscle>()
  for (const workout of workouts) {
    if (workout.day < dates[0] || workout.day > dates[6]) continue
    for (const set of workout.sets) {
      const exercise = exerciseByName(set.exercise)
      exercise?.primary.forEach(muscle => primary.add(muscle))
      exercise?.secondary.forEach(muscle => secondary.add(muscle))
    }
  }
  return { dates, volume, primary: [...primary], secondary: [...secondary].filter(muscle => !primary.has(muscle)) }
}

export function trainingStreak(workouts: readonly Workout[], day: string) {
  const days = new Set(workouts.map(workout => workout.day))
  let date = days.has(day) ? day : shiftDay(day, -1)
  let streak = 0
  while (days.has(date)) {
    streak++
    date = shiftDay(date, -1)
  }
  return streak
}

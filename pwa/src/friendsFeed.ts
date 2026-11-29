import type { Workout } from './data.ts'
import { personalRecords } from './workoutRecords.ts'

export type FeedExercise = {name: string; sets: number; best: {weight: number; reps: number}}
export type FeedPreview = {
  workout: Workout; sample: boolean; volume: number; sets: number; records: number; exercises: FeedExercise[]
}

// Synthetic, clearly labelled. Shown only when the journal has no workout to preview.
export function sampleWorkout(day: string): Workout {
  const sets = (exercise: string, rows: [number, number][]) =>
    rows.map(([weight, reps], index) => ({id: `friends-sample-${exercise}-${index}`, exercise, weight, reps}))
  return {
    id: 'friends-sample', day, name: 'Push day',
    sets: [
      ...sets('Dumbbell bench press', [[60, 10], [65, 8], [65, 8]]),
      ...sets('Incline dumbbell press', [[50, 10], [50, 9]]),
      ...sets('Cable fly', [[30, 12], [30, 12]]),
      ...sets('Triceps pushdown', [[45, 12], [45, 11]]),
    ],
  }
}

const usable = (weight: number, reps: number) =>
  Number.isFinite(weight) && weight >= 0 && Number.isSafeInteger(reps) && reps > 0

export function feedPreview(history: readonly Workout[], today: string): FeedPreview {
  // `history` is newest first. The newest workout with a finished set is the one to show.
  const real = history.find(workout => workout.sets.some(set => usable(set.weight, set.reps)))
  const workout = real ?? sampleWorkout(today)
  const order: string[] = []
  const groups = new Map<string, FeedExercise>()
  let volume = 0
  let sets = 0
  for (const set of workout.sets) {
    if (!usable(set.weight, set.reps)) continue
    sets += 1
    volume += set.weight * set.reps
    let group = groups.get(set.exercise)
    if (!group) {
      group = {name: set.exercise, sets: 0, best: {weight: set.weight, reps: set.reps}}
      groups.set(set.exercise, group)
      order.push(set.exercise)
    }
    group.sets += 1
    if (set.weight > group.best.weight || (set.weight === group.best.weight && set.reps > group.best.reps)) {
      group.best = {weight: set.weight, reps: set.reps}
    }
  }
  const records = real ? personalRecords(workout, history).size : 0
  return {workout, sample: !real, volume, sets, records, exercises: order.map(name => groups.get(name)!)}
}

const dayNumber = (day: string) => Math.round(Date.parse(day + 'T12:00:00Z') / 86_400_000)

export function timeAgo(day: string, today: string): string {
  const days = dayNumber(today) - dayNumber(day)
  if (!Number.isFinite(days)) return ''
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`
  return `${Math.floor(days / 30)} months ago`
}

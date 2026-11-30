import type { Workout } from '../data.ts'
import { exerciseByName } from '../exercises/query.ts'
import { exerciseKey } from '../exercises/types.ts'

export const chartRanges = ['1W', '1M', '3M', '6M', '1Y', 'All'] as const
export type ChartRange = typeof chartRanges[number]

const rangeDays: Record<Exclude<ChartRange, 'All'>, number> = {
  '1W': 7,
  '1M': 30,
  '3M': 91,
  '6M': 182,
  '1Y': 365,
}

const exerciseName = (name: string) => exerciseKey(exerciseByName(name)?.name ?? name)

/** Epley estimate. A single completed rep is the load itself. */
export function estimated1RM(weight: number, reps: number): number | undefined {
  if (!(weight > 0) || !Number.isFinite(weight) || !Number.isSafeInteger(reps) || reps < 1 || reps > 36) return
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

export function shiftDay(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export type RmPoint = { day: string; e1rm: number; average: number }

export function seriesForExercise(
  workouts: readonly Workout[], exercise: string, end: string, workoutId?: string,
): RmPoint[] {
  const name = exerciseName(exercise)
  const best = new Map<string, number>()
  const ordered = [...workouts]
    .filter(workout => workout.day <= end && (workoutId === undefined || workout.id === workoutId))
    .sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id))
  for (const workout of ordered) {
    for (const set of workout.sets) {
      if (exerciseName(set.exercise) !== name) continue
      const estimate = estimated1RM(set.weight, set.reps)
      if (estimate === undefined) continue
      const prior = best.get(workout.day)
      if (prior === undefined || estimate > prior) best.set(workout.day, estimate)
    }
  }
  const days = [...best.keys()].sort()
  const estimates = days.map(day => best.get(day)!)
  return days.map((day, index) => {
    const window = estimates.slice(Math.max(0, index - 2), index + 1)
    const average = window.reduce((sum, value) => sum + value, 0) / window.length
    return { day, e1rm: estimates[index], average }
  })
}

export function filterRange<T extends { day: string }>(points: readonly T[], end: string, range: ChartRange): T[] {
  const until = points.filter(point => point.day <= end)
  if (range === 'All') return until
  const start = shiftDay(end, -(rangeDays[range] - 1))
  return until.filter(point => point.day >= start)
}

export function brushForRange(points: readonly { day: string }[], end: string, range: ChartRange): [number, number] {
  if (!points.length) return [0, 0]
  const visible = filterRange(points, end, range)
  if (!visible.length) return [0, points.length - 1]
  const first = points.findIndex(point => point.day === visible[0].day)
  const last = points.findIndex(point => point.day === visible[visible.length - 1].day)
  return [Math.max(0, first), Math.max(0, last)]
}

export function panBrush(length: number, start: number, end: number, delta: number): [number, number] {
  const width = Math.max(0, end - start)
  const maxStart = Math.max(0, length - 1 - width)
  const next = Math.min(maxStart, Math.max(0, start + delta))
  return [next, next + width]
}

export function clampBrush(length: number, start: number, end: number): [number, number] {
  if (length <= 1) return [0, 0]
  const low = Math.max(0, Math.min(start, length - 1))
  const high = Math.max(low, Math.min(end, length - 1))
  return [low, high]
}

export function peakOf(points: readonly RmPoint[]) {
  if (!points.length) return
  return Math.max(...points.map(point => point.e1rm))
}

export function changePercent(points: readonly RmPoint[]) {
  if (points.length < 2 || !(points[0].e1rm > 0)) return
  return (points[points.length - 1].e1rm - points[0].e1rm) / points[0].e1rm * 100
}

export function exercisesWithEstimates(workouts: readonly Workout[], end: string) {
  const names = new Map<string, string>()
  for (const workout of workouts) {
    if (workout.day > end) continue
    for (const set of workout.sets) {
      if (estimated1RM(set.weight, set.reps) === undefined) continue
      const key = exerciseName(set.exercise)
      if (!names.has(key)) names.set(key, set.exercise.trim())
    }
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b))
}

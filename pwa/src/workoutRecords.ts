import type { SetRecord, Workout } from './data.ts'
import { exerciseByName } from './exercises/query.ts'
import { exerciseKey } from './exercises/types.ts'

export function isRir(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function parseRir(value: string): number | undefined {
  if (!value.trim()) return undefined
  const number = Number(value)
  return isRir(number) ? number : undefined
}

const key = (name: string) => exerciseKey(exerciseByName(name)?.name ?? name)
type Candidate = Omit<SetRecord, 'weight'> & { weight: number | null }

export const prHint = 'PR: a heavier load for the same exercise than in any earlier finished workout in this journal. First logs and ties do not count.'

// Compare sets with earlier workouts in journal date order, using save order on the same day.
function recordTracker() {
  const best = new Map<string, number>()
  return (sets: readonly Candidate[]) => {
    const heaviest = new Map<string, { id: string; weight: number }>()
    for (const { id, exercise, reps, weight } of sets) {
      if (!exercise.trim() || !Number.isSafeInteger(reps) || reps <= 0 ||
        weight === null || !Number.isFinite(weight) || weight < 0) continue
      const name = key(exercise)
      const current = heaviest.get(name)
      if (!current || weight > current.weight) heaviest.set(name, { id, weight })
    }
    const records = new Set<string>()
    for (const [name, { id, weight }] of heaviest) {
      const prior = best.get(name)
      if (prior !== undefined && weight > prior) records.add(id)
      if (prior === undefined || weight > prior) best.set(name, weight)
    }
    return records
  }
}

export function personalRecords(
  workout: { id: string; day: string; sets: readonly Candidate[] }, history: readonly Workout[],
): Set<string> {
  const compare = recordTracker()
  const position = history.findIndex(previous => previous.id === workout.id)
  for (const [index, previous] of history.entries()) {
    if (previous.day > workout.day ||
      (previous.day === workout.day && position !== -1 && index >= position)) continue
    compare(previous.sets)
  }
  return compare(workout.sets)
}

export function countRecordsInRange(history: readonly Workout[], start: string, end: string) {
  const compare = recordTracker()
  let count = 0
  const ordered = history.filter(workout => workout.day <= end).sort((a, b) => a.day.localeCompare(b.day))
  for (const workout of ordered) {
    const records = compare(workout.sets)
    if (workout.day >= start) count += records.size
  }
  return count
}

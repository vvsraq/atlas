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

export function personalRecords(workout: {
  id: string
  day: string
  sets: readonly (Omit<SetRecord, 'weight'> & { weight: number | null })[]
}, history: readonly Workout[]): Set<string> {
  const best = new Map<string, { weight: number; repsByWeight: Map<number, number> }>()
  const records = new Set<string>()
  const compare = (set: SetRecord, findRecord: boolean) => {
    const name = key(set.exercise)
    const prior = best.get(name)
    const reps = prior?.repsByWeight.get(set.weight)
    if (findRecord && prior && (set.weight > prior.weight || (reps !== undefined && set.reps > reps))) {
      records.add(set.id)
    }
    const repsByWeight = prior?.repsByWeight ?? new Map<number, number>()
    repsByWeight.set(set.weight, Math.max(reps ?? 0, set.reps))
    best.set(name, { weight: Math.max(prior?.weight ?? 0, set.weight), repsByWeight })
  }
  const position = history.findIndex(previous => previous.id === workout.id)
  for (const [index, previous] of history.entries()) {
    if (previous.day > workout.day ||
      (previous.day === workout.day && position !== -1 && index >= position)) continue
    for (const set of previous.sets) compare(set, false)
  }
  const known = new Set(best.keys())
  for (const set of workout.sets) {
    if (!set.exercise.trim() || !Number.isSafeInteger(set.reps) || set.reps <= 0 ||
      set.weight === null || !Number.isFinite(set.weight) || set.weight < 0) continue
    compare({ ...set, weight: set.weight }, known.has(key(set.exercise)))
  }
  return records
}

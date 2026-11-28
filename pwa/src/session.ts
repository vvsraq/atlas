import { type Workout } from './data.ts'

// In-progress workouts stay out of the journal key so existing saves and backups keep their format.
export const sessionKey = 'atlas.os.react.session.v1'

export type Sessions = {
  sample: Workout | null
  personal: Workout | null
}

export function emptySessions(): Sessions {
  return { sample: null, personal: null }
}

export function activeSession(sessions: Sessions, demo: boolean) {
  return sessions[demo ? 'sample' : 'personal']
}

export function putSession(sessions: Sessions, demo: boolean, workout: Workout | null): Sessions {
  return { ...sessions, [demo ? 'sample' : 'personal']: workout }
}

export function loggedSets(workout: Workout) {
  return workout.sets.filter(set => set.exercise.trim())
}

function draft(value: unknown): Workout | null {
  if (!value || typeof value !== 'object') return null
  const workout = value as Workout
  if (typeof workout.id !== 'string' || workout.id.trim() === '') return null
  if (typeof workout.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(workout.day)) return null
  if (typeof workout.name !== 'string') return null
  if (!Array.isArray(workout.sets)) return null
  const ids = new Set<string>()
  for (const set of workout.sets) {
    if (!set || typeof set !== 'object') return null
    if (typeof set.id !== 'string' || set.id.trim() === '' || ids.has(set.id)) return null
    if (typeof set.exercise !== 'string') return null
    if (typeof set.reps !== 'number' || !Number.isFinite(set.reps) || set.reps < 0) return null
    if (typeof set.weight !== 'number' || !Number.isFinite(set.weight) || set.weight < 0) return null
    ids.add(set.id)
  }
  return workout
}

export function loadSessions(storage: Pick<Storage, 'getItem'>): Sessions {
  try {
    const raw = storage.getItem(sessionKey)
    if (!raw) return emptySessions()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptySessions()
    const record = parsed as { sample?: unknown; personal?: unknown }
    return { sample: draft(record.sample), personal: draft(record.personal) }
  } catch {
    return emptySessions()
  }
}

export function saveSessions(storage: Pick<Storage, 'setItem'>, sessions: Sessions) {
  storage.setItem(sessionKey, JSON.stringify(sessions))
}

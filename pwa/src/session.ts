import { type SetRecord, type Workout } from './data.ts'
import { isRir } from './workoutRecords.ts'

// In-progress workouts stay out of the journal key so existing saves and backups keep their format.
export const sessionKey = 'atlas.os.react.session.v1'

// A blank weight is null so it is distinct from an entered 0. Finished workouts still store a number.
export type DraftSet = Omit<SetRecord, 'weight'> & { weight: number | null; done?: boolean }
export type DraftWorkout = Omit<Workout, 'sets'> & { sets: DraftSet[] }

export type Sessions = {
  sample: DraftWorkout | null
  personal: DraftWorkout | null
}

export function emptySessions(): Sessions {
  return { sample: null, personal: null }
}

export function activeSession(sessions: Sessions, demo: boolean) {
  return sessions[demo ? 'sample' : 'personal']
}

export function putSession(sessions: Sessions, demo: boolean, workout: DraftWorkout | null): Sessions {
  return { ...sessions, [demo ? 'sample' : 'personal']: workout }
}

export function loggedSets(workout: DraftWorkout) {
  return workout.sets.filter(set => set.done && validDraftSet(set))
}

function mergeValue<T>(base: T, local: T, stored: T): T {
  if (Object.is(local, base)) return stored
  if (Object.is(stored, base)) return local
  return local
}

function sameSet(a: DraftSet, b: DraftSet) {
  return a.exercise === b.exercise && a.reps === b.reps && Object.is(a.weight, b.weight) && a.rir === b.rir && a.tempo === b.tempo && a.done === b.done
}

function mergeSet<T extends DraftSet>(base: T | null, local: T | null, stored: T | null): T | null {
  if (!local && !stored) return null
  if (!local && stored) {
    if (!base) return stored
    return sameSet(stored, base) ? null : stored
  }
  if (local && !stored) {
    if (!base) return local
    return sameSet(local, base) ? null : local
  }
  if (!local || !stored) return null
  const origin = base ?? stored
  const merged = {
    ...local,
    exercise: mergeValue(origin.exercise, local.exercise, stored.exercise),
    reps: mergeValue(origin.reps, local.reps, stored.reps),
    weight: mergeValue(origin.weight, local.weight, stored.weight),
    rir: mergeValue(origin.rir, local.rir, stored.rir),
    tempo: mergeValue(origin.tempo, local.tempo, stored.tempo),
    done: mergeValue(origin.done, local.done, stored.done),
  }
  // A completion from one tab cannot certify values edited in another tab.
  if (merged.done && ![local, stored].some(set => set.done && sameSet(set, merged))) merged.done = false
  if (merged.done === undefined) delete merged.done
  if (merged.rir === undefined) delete merged.rir
  if (merged.tempo === undefined) delete merged.tempo
  return merged
}

function mergeSets<T extends DraftSet>(baseSets: T[], localSets: T[], storedSets: T[]) {
  const baseMap = new Map(baseSets.map(set => [set.id, set]))
  const localMap = new Map(localSets.map(set => [set.id, set]))
  const storedMap = new Map(storedSets.map(set => [set.id, set]))
  const ids: string[] = []
  const seen = new Set<string>()
  for (const set of localSets) {
    ids.push(set.id)
    seen.add(set.id)
  }
  for (const set of storedSets) {
    if (!seen.has(set.id)) ids.push(set.id)
  }
  const merged: T[] = []
  for (const id of ids) {
    const next = mergeSet(baseMap.get(id) ?? null, localMap.get(id) ?? null, storedMap.get(id) ?? null)
    if (next) merged.push(next)
  }
  return merged
}

// Keep fields this tab did not change when another tab has saved a newer draft.
export function mergeDraft(base: DraftWorkout | null, local: DraftWorkout, stored: DraftWorkout | null): DraftWorkout | null {
  if (!stored) return base && base.id === local.id ? null : local
  if (stored.id !== local.id) return stored
  const origin = base && base.id === local.id ? base : stored
  return {
    id: local.id,
    day: mergeValue(origin.day, local.day, stored.day),
    name: mergeValue(origin.name, local.name, stored.name),
    sets: mergeSets(origin.sets, local.sets, stored.sets),
  }
}

export function mergeSavedWorkout(base: Workout, local: Workout, stored: Workout): Workout {
  return {
    ...stored,
    name: mergeValue(base.name, local.name, stored.name),
    sets: mergeSets(base.sets, local.sets, stored.sets),
  }
}

export function validTempo(value: unknown): value is string {
  return typeof value === 'string' && /^\d-\d-\d-\d$/.test(value)
}

export function validDraftSet({ exercise, reps, weight }: DraftSet) {
  return Boolean(exercise.trim()) && Number.isSafeInteger(reps) && reps > 0 && reps <= 1000 &&
    weight !== null && Number.isFinite(weight) && weight >= 0 && weight <= 10000
}

// Done completes a set inside the resumable draft. Finish workout saves only Done sets to history,
// once. Rows that are not Done are listed so the person can finish without them or keep editing.
export function incompleteSets(draft: DraftWorkout) {
  return draft.sets.flatMap((set, index) => set.done && validDraftSet(set) ? [] :
    [`Set ${index + 1}${set.exercise.trim() ? ' · ' + set.exercise.trim() : ''}`])
}

export function validateFinishedWorkout(draft: DraftWorkout): { workout: Workout } | { error: string } {
  const name = draft.name.trim()
  if (!name) return { error: 'Enter a workout name.' }
  if (!draft.sets.length) return { error: 'Add at least one set.' }

  const sets: SetRecord[] = []
  for (const [index, set] of draft.sets.entries()) {
    const exercise = set.exercise.trim()
    const { id, reps, weight } = set
    const number = index + 1
    if (!exercise) return { error: `Enter an exercise for set ${number}.` }
    if (!Number.isSafeInteger(reps) || reps <= 0) {
      return { error: `Enter a positive whole number of reps for set ${number}.` }
    }
    if (weight === null || !Number.isFinite(weight) || weight < 0) {
      return { error: `Enter a weight of 0 or more for set ${number}.` }
    }
    sets.push({ id, exercise, reps, weight, ...(isRir(set.rir) ? { rir: set.rir } : {}), ...(validTempo(set.tempo) ? { tempo: set.tempo } : {}) })
  }
  return { workout: { id: draft.id, day: draft.day, name, sets } }
}

export function sameDraft(a: DraftWorkout | null, b: DraftWorkout | null) {
  if (!a || !b) return a === b
  if (a.id !== b.id || a.day !== b.day || a.name !== b.name || a.sets.length !== b.sets.length) return false
  return a.sets.every((set, index) => {
    const other = b.sets[index]
    return set.id === other.id && sameSet(set, other)
  })
}

function draft(value: unknown): DraftWorkout | null {
  if (!value || typeof value !== 'object') return null
  const workout = value as DraftWorkout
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
    if (set.weight !== null && (typeof set.weight !== 'number' || !Number.isFinite(set.weight) || set.weight < 0)) return null
    ids.add(set.id)
  }
  // Drafts saved before 2.0 have no Done flags. In 1.6 every complete row was a logged set,
  // so an upgraded draft keeps its complete rows marked Done and its unfinished rows open.
  const legacy = workout.sets.every(set => !('done' in set))
  return { ...workout, sets: workout.sets.map(({ rir, done, ...set }) => {
    const next: DraftSet = { ...set, ...(isRir(rir) ? { rir } : {}) }
    if (typeof done === 'boolean') next.done = done
    else if (legacy && validDraftSet(next)) next.done = true
    return next
  }) }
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

// Finishing without the open rows keeps the Done sets in their original order.
export function withoutIncompleteSets(draft: DraftWorkout): DraftWorkout {
  return { ...draft, sets: draft.sets.filter(set => set.done && validDraftSet(set)) }
}

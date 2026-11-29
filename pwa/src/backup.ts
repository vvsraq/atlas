import { appName } from './brand.ts'
import { isRir } from './workoutRecords.ts'
import { nutrients, type State } from './data.ts'
import { isSlot } from './nutrition/diary.ts'
import { microKeys } from './nutrition/micronutrients.ts'
import { validBody, validOverrides } from './nutrition/targets.ts'

const format = 'atlas-os-backup'
const version = 1
const goalKeys = [...nutrients, 'steps', 'sleep', 'water']

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const text = (value: unknown) => typeof value === 'string'
const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0
const absentOrAmount = (value: unknown) => value === undefined || amount(value)
const nonBlank = (value: unknown) => typeof value === 'string' && value.trim() !== ''

function dayKey(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value + 'T')
}

function items(value: unknown, valid: (item: Record<string, unknown>) => boolean) {
  if (!Array.isArray(value)) return false
  const ids = new Set<unknown>()
  return value.every(item => {
    if (!record(item) || !nonBlank(item.id) || ids.has(item.id) || !valid(item)) return false
    ids.add(item.id)
    return true
  })
}

function profile(value: unknown) {
  if (!record(value) || !text(value.name) || !text(value.handle) || !text(value.bio)) return false
  const photo = value.photo
  return photo === undefined || photo === 'avatar.webp' ||
    (typeof photo === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo))
}

function goals(value: unknown) {
  return record(value) && goalKeys.every(key => amount(value[key]))
}

function journal(value: unknown) {
  if (!record(value) || !record(value.days)) return false
  const meals = items(value.meals, meal => (
    dayKey(meal.day) && nonBlank(meal.name) && nutrients.every(key => absentOrAmount(meal[key])) &&
    (meal.photo === undefined || (typeof meal.photo === 'string' && ['breakfast.webp', 'lunch.webp', 'dinner.webp'].includes(meal.photo))) &&
    (meal.slot === undefined || isSlot(meal.slot)) && (meal.source === undefined || meal.source === 'barcode') &&
    (meal.micros === undefined || (record(meal.micros) && Object.entries(meal.micros).every(([key, value]) => (microKeys as string[]).includes(key) && amount(value))))
  ))
  const workouts = items(value.workouts, workout => (
    dayKey(workout.day) && nonBlank(workout.name) && Array.isArray(workout.sets) &&
    workout.sets.length > 0 && items(workout.sets, set => (
      nonBlank(set.exercise) && typeof set.reps === 'number' && Number.isSafeInteger(set.reps) &&
      set.reps > 0 && amount(set.weight) && (set.rir === undefined || isRir(set.rir))
    ))
  ))
  const days = Object.entries(value.days).every(([date, entry]) => (
    dayKey(date) && record(entry) && ['steps', 'sleep', 'water', 'burned'].every(key => absentOrAmount(entry[key]))
  ))
  const chats = items(value.chats, chat => text(chat.prompt) && text(chat.response) && text(chat.time))
  return meals && workouts && days && chats
}

function validState(value: unknown): value is State {
  return record(value) && typeof value.demo === 'boolean' && typeof value.reminders === 'boolean' &&
    text(value.preference) && journal(value.personal) && journal(value.sample) &&
    profile(value.profile) && goals(value.goals) &&
    (value.sampleProfile === undefined || profile(value.sampleProfile)) &&
    (value.sampleGoals === undefined || goals(value.sampleGoals)) &&
    (value.body === undefined || validBody(value.body)) &&
    (value.targetOverrides === undefined || validOverrides(value.targetOverrides))
}

export function encodeBackup(state: State) {
  return JSON.stringify({ format, version, state })
}

export function decodeBackup(contents: string): State {
  let backup: unknown
  try {
    backup = JSON.parse(contents)
  } catch {
    throw new Error('This backup is damaged or is not readable JSON.')
  }
  if (!record(backup) || backup.format !== format) {
    throw new Error('Choose a backup exported from ' + appName + '.')
  }
  if (backup.version !== version) {
    throw new Error('This ' + appName + ' backup version is unsupported.')
  }
  if (!validState(backup.state)) {
    throw new Error('This backup contains missing or invalid journal data.')
  }
  return backup.state
}

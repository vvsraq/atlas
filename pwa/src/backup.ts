import { validTempo } from './session.ts'
import { isUserPhoto, validMealPhoto } from './nutrition/photos.ts'
import { appName } from './brand.ts'
import { isRir } from './workoutRecords.ts'
import { nutrients, type State } from './data.ts'
import { isSlot } from './nutrition/diary.ts'
import { microKeys } from './nutrition/micronutrients.ts'
import { validFoodSources } from './nutrition/foodSources.ts'
import { validBody, validOverrides, validPlan } from './nutrition/targets.ts'
import { maxIngredients, maxServings } from './nutrition/savedFoods.ts'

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

const boundedAmount = (value: unknown, max: number) => amount(value) && Number(value) <= max
const validMicros = (value: unknown, max = Infinity) => value === undefined ||
  (record(value) && Object.entries(value).every(([key, quantity]) => (microKeys as string[]).includes(key) && boundedAmount(quantity, max)))
const positive = (value: unknown, max: number) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= max
const validFood = (food: Record<string, unknown>) => nonBlank(food.id) && nonBlank(food.name) &&
  nonBlank(food.serving) && nutrients.every(key => food[key] === undefined || boundedAmount(food[key], 100_000)) &&
  validMicros(food.micros, 100_000) && (food.photo === undefined || isUserPhoto(food.photo))
const validRecipe = (recipe: Record<string, unknown>) => nonBlank(recipe.name) && positive(recipe.yield, maxServings) &&
  Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 && recipe.ingredients.length <= maxIngredients &&
  recipe.ingredients.every(item => record(item) && record(item.food) && validFood(item.food) && positive(item.servings, maxServings)) &&
  new Set(recipe.ingredients.map(item => item.food.id)).size === recipe.ingredients.length

function journal(value: unknown) {
  if (!record(value) || !record(value.days)) return false
  const meals = items(value.meals, meal => (
    dayKey(meal.day) && nonBlank(meal.name) && nutrients.every(key => absentOrAmount(meal[key])) &&
    validMealPhoto(meal.photo) &&
    (meal.slot === undefined || isSlot(meal.slot)) && (meal.source === undefined || meal.source === 'barcode' || meal.source === 'facts') &&
    validMicros(meal.micros)
  ))
  const workouts = items(value.workouts, workout => (
    dayKey(workout.day) && nonBlank(workout.name) && Array.isArray(workout.sets) &&
    workout.sets.length > 0 && items(workout.sets, set => (
      nonBlank(set.exercise) && typeof set.reps === 'number' && Number.isSafeInteger(set.reps) &&
      set.reps > 0 && amount(set.weight) && (set.rir === undefined || isRir(set.rir)) && (set.tempo === undefined || validTempo(set.tempo))
    ))
  ))
  const quality = (item: unknown) => item === undefined ||
    (typeof item === 'number' && Number.isSafeInteger(item) && item >= 1 && item <= 5)
  const days = Object.entries(value.days).every(([date, entry]) => (
    dayKey(date) && record(entry) && ['steps', 'sleep', 'water', 'burned'].every(key => absentOrAmount(entry[key])) &&
    (entry.cardioMinutes === undefined || amount(entry.cardioMinutes) && Number(entry.cardioMinutes) <= 1440) &&
    (entry.cardioName === undefined || text(entry.cardioName) && String(entry.cardioName).length <= 80) &&
    quality(entry.sleepQuality) &&
    (entry.waterEntries === undefined || items(entry.waterEntries, item => positive(item.ml, 100_000)))
  ))
  const chats = items(value.chats, chat => text(chat.prompt) && text(chat.response) && text(chat.time))
  const hydration = value.hydration
  return meals && workouts && days && chats &&
    (value.weightHistory === undefined || record(value.weightHistory) &&
      Object.entries(value.weightHistory).every(([day, weight]) => dayKey(day) && positive(weight, 500))) &&
    (value.foods === undefined || items(value.foods, validFood)) &&
    (value.recipes === undefined || items(value.recipes, validRecipe)) &&
    (hydration === undefined || record(hydration) && (hydration.unit === 'oz' || hydration.unit === 'ml') &&
      (hydration.targetMl === undefined || hydration.targetMl === 0 || positive(hydration.targetMl, 100_000))) &&
    (value.favorites === undefined || items(value.favorites, food => nonBlank(food.name) &&
      nutrients.every(key => food[key] === undefined || boundedAmount(food[key], 100_000)) && validMicros(food.micros) &&
      (food.serving === undefined || nonBlank(food.serving)) && (food.slot === undefined || isSlot(food.slot)))) &&
    (value.foodSources === undefined || validFoodSources(value.foodSources)) &&
    (value.cardioGoalMinutes === undefined || positive(value.cardioGoalMinutes, 100_000))
}

function validState(value: unknown): value is State {
  return record(value) && typeof value.demo === 'boolean' && typeof value.reminders === 'boolean' &&
    text(value.preference) && journal(value.personal) && journal(value.sample) &&
    profile(value.profile) && goals(value.goals) &&
    (value.sampleProfile === undefined || profile(value.sampleProfile)) &&
    (value.sampleGoals === undefined || goals(value.sampleGoals)) &&
    (value.body === undefined || validBody(value.body)) &&
    (value.targetOverrides === undefined || validOverrides(value.targetOverrides)) &&
    (value.macroPlan === undefined || validPlan(value.macroPlan))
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

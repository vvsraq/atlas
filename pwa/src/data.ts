import type { MealSlot } from './nutrition/diary.ts'
import type { Micros } from './nutrition/micronutrients.ts'
import type { FoodSourcePrefs } from './nutrition/foodSources.ts'
import type { BodyProfile, MacroPlan, TargetOverrides } from './nutrition/targets.ts'
import { hydrationTotal, waterLabel, type HydrationSettings, type WaterEntry, type WaterUnit } from './nutrition/hydration.ts'
import type { Food, Recipe } from './nutrition/savedFoods.ts'
export const demoDay = '2025-11-25'
export const storageKey = 'atlas.os.react.v1'
export const nutrients = ['calories', 'protein', 'carbs', 'fat'] as const
export type Nutrient = typeof nutrients[number]
export type Totals = Record<Nutrient, number>
export type Goals = Totals & {steps: number; sleep: number; water: number}
// 2.5 adds optional slot, micros and source. Older entries have none and still load unchanged.
export type Meal = Partial<Totals> & {id: string; day: string; name: string; photo?: string; slot?: MealSlot; micros?: Micros; source?: 'barcode' | 'facts'}
export type SetRecord = {id: string; exercise: string; reps: number; weight: number; rir?: number; tempo?: string}
export type Workout = {id: string; day: string; name: string; sets: SetRecord[]}
export type DayLog = {
  steps?: number; sleep?: number; water?: number; burned?: number; waterEntries?: WaterEntry[]
  cardioMinutes?: number; cardioName?: string; sleepQuality?: number
}
export type FavoriteFood = Partial<Totals> & { id: string; name: string; serving?: string; micros?: Micros; slot?: MealSlot }
export type Chat = {id: string; prompt: string; response: string; time: string}
export type Journal = {
  meals: Meal[]; workouts: Workout[]; days: Record<string, DayLog>; chats: Chat[]
  weightHistory?: Record<string, number>
  foods?: Food[]; recipes?: Recipe[]; hydration?: HydrationSettings
  favorites?: FavoriteFood[]; foodSources?: FoodSourcePrefs; cardioGoalMinutes?: number
}
export type Profile = {name: string; handle: string; bio: string; photo?: string}
export type State = {
  demo: boolean; sample: Journal; personal: Journal; profile: Profile;
  goals: Goals; sampleGoals?: Goals; sampleProfile?: Profile; reminders: boolean; preference: string
  // Optional body measurements (hydration and older backups) and targets the user typed.
  body?: BodyProfile; targetOverrides?: TargetOverrides; macroPlan?: MacroPlan
}

export const demoGoals: Goals = {steps:20000, calories:2800, protein:180, carbs:320, fat:70, sleep:9, water:1.5}
// Synthetic measurements used only by the Demo journal for its hydration unit. They do not create nutrition targets.
export const demoBody: BodyProfile = {units:'imperial', heightCm:178, weightKg:80, age:30, sex:'male', activity:'moderate', goal:'maintain'}
export const demoProfile: Profile = {name:'Andy', handle:'@demo.fit', bio:'Demo profile', photo:'avatar.webp'}
export const sampleMeals: Meal[] = [
  {id:'sample-breakfast', day:demoDay, name:'Breakfast', calories:620, protein:42, carbs:78, fat:17, photo:'breakfast.webp', slot:'breakfast', micros:{calcium:420, iron:6.5, vitaminC:38, potassium:980, sodium:610, fiber:9}},
  {id:'sample-lunch', day:demoDay, name:'Lunch', calories:860, protein:57, carbs:118, fat:22, photo:'lunch.webp', slot:'lunch', micros:{calcium:260, iron:5.1, vitaminC:62, potassium:1350, sodium:940, fiber:11}},
  {id:'sample-dinner', day:demoDay, name:'Dinner', calories:860, protein:66, carbs:94, fat:21, photo:'dinner.webp', slot:'dinner', micros:{calcium:180, iron:4.4, vitaminC:24, vitaminD:5.2, potassium:1560, sodium:820, fiber:8}},
]
export const sampleChats: Chat[] = [
  {id:'chat-1', prompt:'Workout plan (Torso focus)', time:'Today, 9:14 PM', response:'Demo conversation. The sample dashboard shows Torso as the planned session.'},
  {id:'chat-2', prompt:'Nutrition for 2,800 kcal', time:'Today, 6:27 PM', response:'Demo conversation. The Nutrition screen shows three sample meals.'},
  {id:'chat-3', prompt:'Improve sleep and recovery', time:'Yesterday, 11:02 PM', response:'Demo conversation. You can record sleep on Home and view the entries in Progress.'},
]

export function emptyJournal(): Journal {
  return {meals:[], workouts:[], days:{}, chats:[]}
}
export function initialState(): State {
  return {
    demo:true,
    sample:{...emptyJournal(), meals:sampleMeals, days:{[demoDay]:{steps:12480, burned:2340}}, chats:sampleChats},
    personal:emptyJournal(),
    profile:{name:'', handle:'', bio:''},
    goals:{steps:0, calories:0, protein:0, carbs:0, fat:0, sleep:0, water:0},
    reminders:false,
    preference:'',
  }
}
export function loadState(storage: Pick<Storage, 'getItem'>): State {
  try {
    const raw = storage.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw) as State
      if (typeof parsed.demo === 'boolean' && [parsed.sample,parsed.personal].every(journal =>
        journal && Array.isArray(journal.meals) && Array.isArray(journal.workouts) &&
        Array.isArray(journal.chats) && journal.days && typeof journal.days === 'object')) {
        return {...initialState(), ...parsed}
      }
    }
  } catch {
    // An unreadable local record cannot provide a usable journal.
  }
  return initialState()
}
export function dateKey(date = new Date()) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map((value,index) => String(value).padStart(index ? 2 : 4,'0')).join('-')
}
export function dayDate(day: string) { return new Date(day + 'T12:00:00') }
export function shiftDay(day: string, offset: number) {
  const date = dayDate(day)
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}
export function daysOfWeek(day: string) {
  const weekday = dayDate(day).getDay()
  return Array.from({length:7}, (_,index) => shiftDay(day,index-weekday))
}
export const formatDate = (day: string) => dayDate(day).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})
export const formatNumber = (value: number) => value.toLocaleString('en-US',{maximumFractionDigits:2})
export const percent = (value: number, goal: number) => goal > 0 ? Math.round(value / goal * 100) : 0
export const uid = () => typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2)
export function mealTotals(meals: Meal[]): Totals {
  return meals.reduce((sum, meal) => {
    for (const key of nutrients) sum[key] += meal[key] ?? 0
    return sum
  }, {calories:0, protein:0, carbs:0, fat:0})
}
export function saveEntry<T extends {id:string}>(list: T[], entry: T) {
  return list.some(item => item.id === entry.id) ? list.map(item => item.id === entry.id ? entry : item) : [...list,entry]
}
export const removeEntry = <T extends {id:string}>(list:T[], id:string) => list.filter(item => item.id !== id)

export function summarize(journal: Journal, day: string, prompt: string, waterUnit: WaterUnit = journal.hydration?.unit ?? 'oz') {
  const meals = journal.meals.filter(meal => meal.day === day)
  const workouts = journal.workouts.filter(workout => workout.day === day)
  const log = journal.days[day] ?? {}
  const query = prompt.toLowerCase()
  if (/protein|food|nutrition|meal|calori/.test(query)) {
    const count = meals.length
    const totals = mealTotals(meals)
    if (/calori/.test(query) && count) {
      return meals.some(meal => meal.calories !== undefined)
        ? `Your meal entries for ${formatDate(day)} contain ${formatNumber(totals.calories)} recorded kcal.`
        : 'Your meal entries for this date have no recorded calorie values.'
    }
    return count ? `On ${formatDate(day)} you logged ${count} meal${count === 1 ? '' : 's'}: ${meals.map(meal => meal.name).join(', ')}.` +
      (meals.some(meal => meal.protein !== undefined) ? ` The protein recorded on those entries totals ${formatNumber(totals.protein)} g.` : '') :
      `There are no meals recorded for ${formatDate(day)}. You can add one from Nutrition.`
  }
  if (/hydration|water/.test(query)) {
    return log.water === undefined && !log.waterEntries?.length
      ? 'There is no hydration entry for this date. You can record one from Home or Nutrition.'
      : `You recorded ${waterLabel(hydrationTotal(log), waterUnit)} for ${formatDate(day)}.`
  }
  if (/sleep|recovery/.test(query)) {
    return log.sleep === undefined ? 'There is no sleep entry for this date. You can record one from Home.' : `You recorded ${formatNumber(log.sleep)} hours of sleep for ${formatDate(day)}.`
  }
  if (/last workout|last session|show my sets/.test(query)) {
    const last = [...journal.workouts].reverse().sort((a, b) => b.day.localeCompare(a.day))[0]
    if (!last) return 'There are no finished workouts in this journal yet.'
    const moves = [...new Set(last.sets.map(set => set.exercise))]
    return `Your last workout was ${last.name} on ${formatDate(last.day)}. You logged ${last.sets.length} ${last.sets.length === 1 ? 'set' : 'sets'} across ${moves.join(', ')}.`
  }
  if (/workout|training|split/.test(query)) {
    return workouts.length ? `You saved ${workouts.map(workout => workout.name).join(', ')} on ${formatDate(day)}. Open Workouts to review your sets.` : 'There is no saved workout for this date. Open Workouts to start a session or browse your history.'
  }
  return `${formatDate(day)} has ${meals.length} meal entries and ${workouts.length} saved workouts.` +
    (log.steps === undefined ? ' No steps were recorded.' : ` You recorded ${formatNumber(log.steps)} steps.`)
}

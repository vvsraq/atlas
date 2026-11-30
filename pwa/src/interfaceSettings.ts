import { initialState, type Journal, type State } from './data.ts'
import { splits, weekdays } from './training/splits.ts'

export const interfaceSettingsKey = 'atlas.os.interface.v1'
export const themes = ['System', 'Light', 'Dark', 'Gold & Red', 'Black & Purple', 'White & Blue'] as const

export const themeCanvas: Record<string, string> = {
  light: '#FAFAFC',
  dark: '#0B0B0F',
  'gold-red': '#14080C',
  'black-purple': '#000000',
  'white-blue': '#F4F7FB',
}

/** The attribute and status-bar color for a saved theme. System follows the device. */
export function themeChoice(theme: typeof themes[number], prefersLight: boolean) {
  const attribute = theme === 'Gold & Red' ? 'gold-red'
    : theme === 'Black & Purple' ? 'black-purple'
    : theme === 'White & Blue' ? 'white-blue'
    : theme === 'Light' || (theme === 'System' && prefersLight) ? 'light'
    : 'dark'
  const lightBar = attribute === 'light' || attribute === 'white-blue'
  return { attribute, canvas: themeCanvas[attribute], statusBar: lightBar ? 'default' : 'black-translucent' }
}
export const modes = ['Simple', 'Detailed'] as const
export const experienceLevels = ['Just starting', 'A while', 'Years'] as const
export type InterfaceSettings = {
  version: 1
  setupDone: boolean
  theme: typeof themes[number]
  mode: typeof modes[number]
  experience: typeof experienceLevels[number] | ''
  days: number[]
}

export function defaultInterfaceSettings(): InterfaceSettings {
  return { version: 1, setupDone: false, theme: 'System', mode: modes[0], experience: '', days: [] }
}

function choice<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}

export function loadInterfaceSettings(storage: Pick<Storage, 'getItem'>): InterfaceSettings {
  const defaults = defaultInterfaceSettings()
  try {
    const raw = storage.getItem(interfaceSettingsKey)
    const value = raw ? JSON.parse(raw) : null
    if (value?.version !== 1) return defaults
    const days = Array.isArray(value.days)
      ? weekdays.flatMap((_, index) => value.days.includes(index) ? [index] : [])
      : []
    return {
      ...defaults,
      setupDone: value.setupDone === true,
      theme: choice(themes, value.theme) ? value.theme : defaults.theme,
      mode: value.mode === 'Show me everything' ? 'Detailed'
        : choice(modes, value.mode) ? value.mode : defaults.mode,
      experience: choice(experienceLevels, value.experience) ? value.experience : defaults.experience,
      days,
    }
  } catch {
    return defaults
  }
}

export function hasEntries(journal: Journal) {
  return journal.workouts.length > 0 || journal.meals.length > 0 || journal.chats.length > 0 ||
    Object.values(journal.days).some(day => Object.values(day).some(value => value !== undefined))
}

export function hasExistingJournal(state: State) {
  return !state.demo || hasEntries(state.personal) ||
    Object.values(state.profile).some(value => Boolean(value?.trim())) ||
    Boolean(state.sampleProfile) || JSON.stringify(state.sample) !== JSON.stringify(initialState().sample)
}

// Training days place sessions on Home’s week strip. Beginners get up to three exercises
// per planned session. Other experience levels and an unknown level use the full plan.
export function plannedWeek({ days, experience }: Pick<InterfaceSettings, 'days' | 'experience'>) {
  const splitId = days.length >= 4 ? 'upper-lower-4'
    : days.length === 3 ? 'full-body-3' : 'full-body-2'
  const split = splits.find(item => item.id === splitId)!
  const sessions = Object.values(split.layout)
  return days.map((day, index) => {
    const session = sessions[index]
    return {
      day,
      name: session?.focus.split(' · ')[0] ?? 'Open workout',
      exercises: session ? (experience === experienceLevels[0] ? session.exercises.slice(0, 3) : session.exercises) : [],
    }
  })
}

export function nextPlannedWorkout(settings: InterfaceSettings, day: string) {
  const weekday = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7
  return plannedWeek(settings).find(session => session.day === weekday)
}

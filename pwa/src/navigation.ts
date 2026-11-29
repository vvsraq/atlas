// Main tab bar: order, route mapping, and the pure geometry used by press-and-slide.
export const tabs = [
  {route: '', label: 'Home', icon: 'home'},
  {route: 'workouts', label: 'Workouts', icon: 'workouts'},
  {route: 'library', label: 'Library', icon: 'search'},
  {route: 'friends', label: 'Friends', icon: 'friends'},
  {route: 'settings', label: 'You', icon: 'profile'},
] as const

export type TabRoute = typeof tabs[number]['route']

/** The tab a screen belongs to. Screens without a tab (Nutrition, Progress, Alfred) return their own route. */
export function tabForScreen(screen: string): string {
  if (screen === 'steps' || screen === 'calories') return ''
  if (screen === 'anatomy' || screen === 'training') return 'workouts'
  if (screen === 'profile') return 'settings'
  return screen
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Tab under a pointer x, for a bar that starts at `left`, is `width` wide, and has `count` equal tabs. */
export function tabIndexAt(x: number, left: number, width: number, count: number): number {
  if (!(width > 0) || count < 1) return 0
  return clamp(Math.floor((x - left) / width * count), 0, count - 1)
}

/** Fractional tab position (0 = first tab centred) for a highlight that follows the finger. */
export function slidePosition(x: number, left: number, width: number, count: number): number {
  if (!(width > 0) || count < 1) return 0
  return clamp((x - left) / width * count - 0.5, 0, count - 1)
}

/** Next tab for a key press, or undefined when the key is not a tab-list key. */
export function nextTabIndex(key: string, from: number, count: number): number | undefined {
  if (key === 'ArrowRight') return (from + 1) % count
  if (key === 'ArrowLeft') return (from - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}

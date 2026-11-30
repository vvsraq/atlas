export const deviceSources = [
  { id: 'yours', label: 'Your foods', available: true, note: 'Foods you saved or logged on this device.' },
  { id: 'atlas', label: 'Atlas foods', available: true, note: 'A few example foods stored in the app. There is no shared community catalog.' },
  { id: 'cronometer', label: 'Cronometer imports', available: false, note: 'Not available. There is no keyless catalog, and this app does not read that export.' },
  { id: 'macrofactor', label: 'MacroFactor imports', available: false, note: 'Not available. There is no keyless catalog.' },
  { id: 'openFoodFacts', label: 'Open Food Facts', available: true, note: 'Public product search. No account and no key.' },
] as const

export const catalogSources = [
  { id: 'usda', label: 'USDA FoodData Central', note: 'Not available. The public API needs a key, and this app does not ship one.' },
  { id: 'cnf', label: 'Canadian Nutrient File', note: 'Not available. This build does not include that dataset.' },
  { id: 'ciqual', label: 'Ciqual', note: 'Not available. This build does not include that dataset.' },
  { id: 'cofid', label: 'CoFID', note: 'Not available. This build does not include that dataset.' },
  { id: 'afcd', label: 'AFCD', note: 'Not available. This build does not include that dataset.' },
  { id: 'fineli', label: 'Fineli', note: 'Not available. This build does not include that dataset.' },
  { id: 'matvaretabellen', label: 'Matvaretabellen', note: 'Not available. This build does not include that dataset.' },
  { id: 'livsmedelsverket', label: 'Livsmedelsverket', note: 'Not available. This build does not include that dataset.' },
  { id: 'wafct', label: 'WAFCT', note: 'Not available. This build does not include that dataset.' },
] as const

export type FoodSourcePrefs = { yours: boolean; atlas: boolean; openFoodFacts: boolean }

export const defaultFoodSources = (): FoodSourcePrefs => ({ yours: true, atlas: true, openFoodFacts: true })
export const initialFoodSources: FoodSourcePrefs = { yours: true, atlas: true, openFoodFacts: true }

export function validFoodSources(value: unknown): value is FoodSourcePrefs {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return typeof record.yours === 'boolean' && typeof record.atlas === 'boolean' && typeof record.openFoodFacts === 'boolean'
}

export type SearchSource = 'yours' | 'atlas' | 'facts' | 'recipe'

export function sourceEnabled(source: SearchSource, prefs: FoodSourcePrefs) {
  if (source === 'yours') return prefs.yours
  if (source === 'atlas') return prefs.atlas
  if (source === 'facts') return prefs.openFoodFacts
  return true
}

import { nutrients, type Totals } from '../data.ts'
import { scaleMicros, microKeys, type Micros } from './micronutrients.ts'

export type FoodValues = Partial<Totals> & { micros?: Micros }
export type Food = FoodValues & { id: string; name: string; serving: string; photo?: string }
export type Ingredient = { food: Food; servings: number }
export type Recipe = { id: string; name: string; yield: number; ingredients: Ingredient[] }

export const maxServings = 1000
export const maxIngredients = 30

export function scaleFood(food: FoodValues, servings: number): FoodValues {
  const values: FoodValues = {}
  for (const key of nutrients) {
    const value = food[key]
    if (value !== undefined) values[key] = Number((value * servings).toFixed(2))
  }
  const micros = scaleMicros(food.micros, servings)
  if (Object.keys(micros).length) values.micros = micros
  return values
}

export function perRecipeServing(recipe: Recipe): FoodValues {
  const values: FoodValues = {}
  function total(read: (food: Food) => number | undefined) {
    let sum = 0
    for (const { food, servings } of recipe.ingredients) {
      const value = read(food)
      if (value === undefined) return
      sum += value * servings
    }
    return sum / recipe.yield
  }
  for (const key of nutrients) {
    const sum = total(food => food[key])
    if (sum !== undefined) values[key] = sum
  }
  const micros: Micros = {}
  for (const key of microKeys) {
    const sum = total(food => food.micros?.[key])
    if (sum !== undefined) micros[key] = sum
  }
  if (Object.keys(micros).length) values.micros = micros
  return values
}

import { FoodPhoto, FoodThumbnail } from './FoodPhoto'
import { useState, type FormEvent } from 'react'
import { formatDate, formatNumber, nutrients, uid, type Meal } from './data'
import { mealSlots, slotForTime, slotLabels, type MealSlot } from './nutrition/diary'
import { microDefs, type Micros } from './nutrition/micronutrients'
import { maxIngredients, maxServings, perRecipeServing, scaleFood, type Food, type FoodValues, type Ingredient, type Recipe } from './nutrition/savedFoods'

const examples: Food[] = [
  { id: 'atlas-generic-oats', name: 'Rolled oats, dry', serving: '40 g', calories: 150, protein: 5, carbs: 27, fat: 3 },
  { id: 'atlas-generic-banana', name: 'Banana', serving: '1 medium', calories: 105, protein: 1.3, carbs: 27, fat: .4 },
  { id: 'atlas-generic-rice', name: 'White rice, cooked', serving: '100 g', calories: 130, protein: 2.7, carbs: 28, fat: .3 },
  { id: 'atlas-generic-yogurt', name: 'Plain Greek yogurt', serving: '100 g', calories: 59, protein: 10, carbs: 3.6, fat: .4 },
]
const nutrientLabels = ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)']
type View = 'list' | 'food' | 'recipe' | 'log' | 'delete'

function readAmount(form: FormData, key: string) {
  const input = form.get(key)
  return typeof input === 'string' && input.trim() !== '' ? Number(input) : undefined
}

function FoodEditor({ food, save, back }: { food?: Food; save: (food: Food) => Promise<boolean>; back: () => void }) {
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState(food?.photo)
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const serving = String(form.get('serving')).trim()
    if (!name || !serving) {
      setError('Enter a food name and serving size.')
      return
    }
    const values: FoodValues = {}
    for (const key of nutrients) values[key] = readAmount(form, key)
    const micros: Micros = {}
    for (const { key } of microDefs) {
      const value = readAmount(form, key)
      if (value !== undefined) micros[key] = value
    }
    if (Object.keys(micros).length) values.micros = micros
    setBusy(true)
    if (await save({ id: food?.id ?? uid(), name, serving, ...values, ...(photo ? { photo } : {}) })) back()
    setBusy(false)
  }
  return <form onSubmit={submit}>
    <h3>{food ? 'Edit custom food' : 'Create food'}</h3>
    <FoodPhoto photo={photo} onChange={setPhoto} />
    <label>Food name<input name="name" maxLength={100} defaultValue={food?.name} required /></label>
    <label>Serving size<input name="serving" maxLength={80} defaultValue={food?.serving} placeholder="e.g. 1 cup" required /></label>
    <p className="form-note">Enter the values per serving. Leave unknown values blank.</p>
    <div className="form-grid">{nutrients.map((key, index) => <label key={key}>{nutrientLabels[index]}
      <input name={key} inputMode="decimal" type="number" min="0" max="100000" step="any" defaultValue={food?.[key]} />
    </label>)}</div>
    <details className="micro-fields"><summary>Vitamins and minerals (optional)</summary>
      <div className="form-grid">{microDefs.map(({ key, label, unit }) => <label key={key}>{label} ({unit})
        <input name={key} inputMode="decimal" type="number" min="0" max="100000" step="any" defaultValue={food?.micros?.[key]} />
      </label>)}</div>
    </details>
    {error && <p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>Save food</button>
    <button type="button" className="secondary" disabled={busy} onClick={back}>Back to saved foods</button>
  </form>
}

function RecipeEditor({ recipe, foods, save, back }: {
  recipe?: Recipe; foods: Food[]; save: (recipe: Recipe) => Promise<boolean>; back: () => void
}) {
  const [ingredients, setIngredients] = useState<Ingredient[]>(() => recipe?.ingredients ?? [])
  const [foodId, setFoodId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !ingredients.length) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    if (!name) { setError('Enter a recipe name.'); return }
    const next = ingredients.map((ingredient, index) => ({ ...ingredient, servings: Number(form.get('ingredient-' + index)) }))
    setBusy(true)
    if (await save({ id: recipe?.id ?? uid(), name, yield: Number(form.get('yield')), ingredients: next })) back()
    setBusy(false)
  }
  return <form onSubmit={submit}>
    <h3>{recipe ? 'Edit recipe' : 'New recipe'}</h3>
    <label>Recipe name<input name="name" maxLength={100} defaultValue={recipe?.name} required /></label>
    <label>Recipe yield (servings)<input name="yield" type="number" inputMode="decimal" min=".01" max={maxServings}
      step="any" defaultValue={recipe?.yield ?? 1} required /></label>
    <p className="form-note">Add saved foods and enter how many servings go into the whole recipe.</p>
    {!foods.length && !ingredients.length && <p className="form-note">Create a custom food first so you can use it as an ingredient.</p>}
    {ingredients.map(({ food, servings }, index) => <fieldset className="recipe-item" key={food.id}>
      <legend>{food.name}</legend>
      <label>Ingredient servings<input name={'ingredient-' + index} type="number" inputMode="decimal" min=".01" max={maxServings}
        step="any" defaultValue={servings} required /></label>
      <p className="form-note">One serving: {food.serving}</p>
      <button type="button" className="text-button" onClick={() => setIngredients(items => items.filter((_, itemIndex) => index !== itemIndex))}>
        Remove {food.name}
      </button>
    </fieldset>)}
    {ingredients.length < maxIngredients && <>
      <label>Choose a saved food<select value={foodId} onChange={event => setFoodId(event.target.value)}>
        <option value="">Choose food</option>
        {foods.filter(food => !ingredients.some(item => item.food.id === food.id)).map(food =>
          <option key={food.id} value={food.id}>{food.name}</option>)}
      </select></label>
      <button type="button" className="secondary" disabled={!foodId} onClick={() => {
        const food = foods.find(item => item.id === foodId)
        if (food) setIngredients(items => [...items, { food, servings: 1 }])
        setFoodId('')
      }}>Add ingredient</button>
    </>}
    {error && <p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={!ingredients.length || busy}>Save recipe</button>
    <button type="button" className="secondary" disabled={busy} onClick={back}>Back to saved foods</button>
  </form>
}

export function SavedFoods({ foods, recipes, day, log, saveFood, saveRecipe, remove, scan }: {
  foods: Food[]; recipes: Recipe[]; day: string; log: (meal: Meal) => Promise<boolean>
  saveFood: (food: Food) => Promise<boolean>; saveRecipe: (recipe: Recipe) => Promise<boolean>
  remove: (kind: 'food' | 'recipe', id: string) => Promise<boolean>
  scan: () => void
}) {
  const [view, setView] = useState<View>('list')
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<{ kind: 'food'; item: Food } | { kind: 'recipe'; item: Recipe }>()
  const [busy, setBusy] = useState(false)
  const back = () => { setView('list'); setSelection(undefined) }

  if (view === 'food') return <FoodEditor food={selection?.kind === 'food' ? selection.item : undefined} save={saveFood} back={back} />
  if (view === 'recipe') return <RecipeEditor recipe={selection?.kind === 'recipe' ? selection.item : undefined} foods={foods} save={saveRecipe} back={back} />
  if (view === 'delete' && selection) return <div className="confirm">
    <p>Delete {selection.item.name} from saved foods? Meals already logged and recipe ingredients keep their saved amounts.</p>
    <button className="secondary" disabled={busy} onClick={back}>Cancel</button>
    <button className="primary" disabled={busy} onClick={async () => {
      if (busy) return
      setBusy(true)
      if (await remove(selection.kind, selection.item.id)) back()
      setBusy(false)
    }}>Delete</button>
  </div>
  if (view === 'log' && selection) {
    const { item } = selection
    const values = selection.kind === 'food' ? selection.item : perRecipeServing(selection.item)
    return <form onSubmit={async event => {
      event.preventDefault()
      if (busy) return
      const form = new FormData(event.currentTarget)
      setBusy(true)
      if (!await log({ id: uid(), name: item.name, day, slot: form.get('slot') as MealSlot, ...scaleFood(values, Number(form.get('servings'))), ...(selection.kind === 'food' && selection.item.photo ? { photo: selection.item.photo } : {}) })) setBusy(false)
    }}>
      <h3>{item.name}</h3>
      {selection.kind === 'food' && <FoodPhoto photo={selection.item.photo} onChange={async photo => {
        const next = { ...selection.item, photo }
        if (await saveFood(next)) setSelection({ kind: 'food', item: next })
      }} />}
      <p className="form-note">Add to {formatDate(day)}.</p>
      <p className="form-note">{selection.kind === 'food' ? 'Serving size: ' + selection.item.serving : `Makes ${formatNumber(selection.item.yield)} servings`}</p>
      <p className="form-note">{values.calories === undefined ? 'Calories not listed' : formatNumber(values.calories) + ' kcal per serving'}</p>
      <label>Servings<input type="number" name="servings" inputMode="decimal" min=".01" max="100" step="any" defaultValue="1" required /></label>
      <label>Meal group<select name="slot" defaultValue={slotForTime()}>
        {mealSlots.map(slot => <option key={slot} value={slot}>{slotLabels[slot]}</option>)}
      </select></label>
      <button className="primary" disabled={busy}>Add to diary</button>
      <button type="button" className="secondary" disabled={busy} onClick={back}>Back to saved foods</button>
    </form>
  }

  const entries = [
    ...foods.map(item => ({ kind: 'food' as const, item })),
    ...recipes.map(item => ({ kind: 'recipe' as const, item })),
    ...examples.filter(item => !foods.some(food => food.id === item.id)).map(item => ({ kind: 'food' as const, item })),
  ].filter(({ item }) => item.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="nutrition-sheet-stack">
    <label>Search foods and recipes<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try oats or rice" /></label>
    <p className="sheet-copy">Saved foods and photos stay on this device.</p>
    <div className="nutrition-actions">
      <button className="secondary" onClick={() => setView('food')} aria-label="New custom food">Create food</button>
      <button className="secondary" onClick={scan}>Scan barcode</button>
      <button className="secondary" onClick={() => setView('recipe')}>New recipe</button>
    </div>
    {!entries.length && <p className="form-note">No foods or recipes match.</p>}
    {entries.map(entry => {
      const bundled = examples.some(item => item.id === entry.item.id) && !foods.some(item => item.id === entry.item.id)
      return <div className="nutrition-library-row" key={entry.kind + entry.item.id}>
      <div className="food-search-row"><FoodThumbnail photo={entry.kind === 'food' ? entry.item.photo : undefined} />
        <div><strong>{entry.item.name}</strong>
          <p className="form-note">{entry.kind === 'food' ? entry.item.serving : `Recipe · ${formatNumber(entry.item.yield)} servings`}</p>
          {bundled && <small>Generic food · approximate values</small>}</div>
      </div>
      <div className="nutrition-actions">
        <button className="secondary" aria-label={'Log ' + entry.item.name} onClick={() => { setSelection(entry); setView('log') }}>Log</button>
        {!bundled && <><button className="text-button" aria-label={'Edit ' + entry.item.name} onClick={() => { setSelection(entry); setView(entry.kind) }}>Edit</button>
        <button className="text-button" aria-label={'Delete ' + entry.item.name} onClick={() => { setSelection(entry); setView('delete') }}>Delete</button></>}
      </div>
    </div>})}
  </div>
}

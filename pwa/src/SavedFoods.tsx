import { FoodDetail, mealValues } from './FoodDetail'
import { FoodPhoto, FoodThumbnail } from './FoodPhoto'
import { useEffect, useState, type FormEvent } from 'react'
import { formatDate, formatNumber, nutrients, uid, type FavoriteFood, type Meal } from './data'
import { Icon } from './scene'
import { catalogSources, deviceSources, initialFoodSources, sourceEnabled, type FoodSourcePrefs } from './nutrition/foodSources'
import { searchFoodFacts } from './nutrition/barcodes'
import { mealSlots, recentMeals, slotForTime, slotLabels, type MealSlot } from './nutrition/diary'
import { microDefs, type Micros } from './nutrition/micronutrients'
import { maxIngredients, maxServings, perRecipeServing, scaleFood, type Food, type FoodValues, type Ingredient, type Recipe } from './nutrition/savedFoods'
import type { EffectiveTargets } from './nutrition/targets'

const examples: Food[] = [
  { id: 'atlas-generic-oats', name: 'Rolled oats, dry', serving: '40 g', calories: 150, protein: 5, carbs: 27, fat: 3 },
  { id: 'atlas-generic-banana', name: 'Banana', serving: '118 g', calories: 105, protein: 1.3, carbs: 27, fat: .4, micros: { vitaminC: 10, potassium: 420, fiber: 3.1 } },
  { id: 'atlas-generic-rice', name: 'White rice, cooked', serving: '100 g', calories: 130, protein: 2.7, carbs: 28, fat: .3 },
  { id: 'atlas-generic-yogurt', name: 'Plain Greek yogurt', serving: '100 g', calories: 59, protein: 10, carbs: 3.6, fat: .4 },
]
const nutrientLabels = ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)']
type View = 'list' | 'food' | 'recipe' | 'detail' | 'delete' | 'sources' | 'quick' | 'log'
const tabs = ['Search', 'Quick add', 'Recipes', 'Favorites', 'Custom', 'Recent'] as const
type Tab = typeof tabs[number]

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

type Pick = {
  kind: 'food' | 'recipe'
  name: string
  serving: string
  source: string
  values: FoodValues
  photo?: string
  food?: Food
  recipe?: Recipe
  bundled?: boolean
}

export function SavedFoods({
  foods, recipes, meals, favorites, prefs, targets, day, log, saveFood, saveRecipe, remove, scan, savePrefs, saveFavorite,
}: {
  foods: Food[]; recipes: Recipe[]; meals: Meal[]; favorites: FavoriteFood[]; prefs?: FoodSourcePrefs
  targets: EffectiveTargets; day: string; log: (meal: Meal) => Promise<boolean>
  saveFood: (food: Food) => Promise<boolean>; saveRecipe: (recipe: Recipe) => Promise<boolean>
  remove: (kind: 'food' | 'recipe', id: string) => Promise<boolean>
  scan: () => void
  savePrefs: (prefs: FoodSourcePrefs) => Promise<boolean>
  saveFavorite: (favorite: FavoriteFood | undefined, name: string) => Promise<boolean>
}) {
  const [sources, setSources] = useState(prefs ?? initialFoodSources)
  useEffect(() => { if (prefs) setSources(prefs) }, [prefs])
  const [view, setView] = useState<View>('list')
  const [tab, setTab] = useState<Tab>('Search')
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<Pick>()
  const [remote, setRemote] = useState<Food[]>([])
  const [remoteNote, setRemoteNote] = useState('')
  const [busy, setBusy] = useState(false)
  const back = () => { setView('list'); setSelection(undefined) }
  useEffect(() => {
    if (!sources.openFoodFacts || query.trim().length < 2 || tab !== 'Search') {
      setRemote(current => current.length ? [] : current)
      setRemoteNote(current => current ? '' : current)
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setRemoteNote('Searching Open Food Facts…')
      searchFoodFacts(query, controller.signal).then(products => {
        setRemote(products.map((item, index) => ({
          id: 'facts-' + index + '-' + item.name, name: item.name, serving: item.serving, ...item.nutrients,
          ...(item.micros ? { micros: item.micros } : {}),
        })))
        setRemoteNote('')
      }).catch(error => {
        if (!controller.signal.aborted) setRemoteNote(error instanceof Error ? 'Open Food Facts could not be reached.' : 'Search failed')
      })
    }, 300)
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [query, sources.openFoodFacts, tab])

  const [slot, setSlot] = useState<MealSlot>(slotForTime)
  async function commit(name: string, values: FoodValues, photo?: string, source?: Meal['source']) {
    if (busy) return false
    setBusy(true)
    const saved = await log({ id: uid(), name, day, slot, ...values, ...(photo ? { photo } : {}), ...(source ? { source } : {}) })
    setBusy(false)
    return saved
  }
  if (view === 'log' && selection?.recipe) {
    const values = perRecipeServing(selection.recipe)
    return <form onSubmit={async event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const chosen = mealSlots.find(item => item === form.get('slot')) ?? slot
      setSlot(chosen)
      const saved = await log({
        id: uid(), name: selection.name, day, slot: chosen, ...scaleFood(values, Number(form.get('servings'))),
      })
      if (saved) back()
    }}>
      <h3>{selection.name}</h3>
      <p className="form-note">{values.calories === undefined ? 'Calories not listed' : formatNumber(values.calories) + ' kcal per serving'}</p>
      <label>Servings<input name="servings" type="number" inputMode="decimal" min=".01" max="100" step="any" defaultValue="1" required /></label>
      <label>Meal group<select name="slot" value={slot} onChange={event => setSlot(event.target.value as MealSlot)}>
        {mealSlots.map(item => <option key={item} value={item}>{slotLabels[item]}</option>)}
      </select></label>
      <button className="primary" disabled={busy}>Add to diary</button>
      <button type="button" className="secondary" disabled={busy} onClick={back}>Back to saved foods</button>
    </form>
  }
  if (view === 'food') return <FoodEditor food={selection?.food} save={saveFood} back={back} />
  if (view === 'recipe') return <RecipeEditor recipe={selection?.recipe} foods={foods} save={saveRecipe} back={back} />
  if (view === 'delete' && selection) return <div className="confirm">
    <p>Delete {selection.name} from saved foods? Meals already logged and recipe ingredients keep their saved amounts.</p>
    <button className="secondary" disabled={busy} onClick={back}>Cancel</button>
    <button className="primary" disabled={busy} onClick={async () => {
      const id = selection.food?.id ?? selection.recipe?.id
      if (!id || busy) return
      setBusy(true)
      if (await remove(selection.kind, id)) back()
      setBusy(false)
    }}>Delete</button>
  </div>
  if (view === 'sources') return <div className="source-sheet">
    <button type="button" className="sheet-back" aria-label="Back to search" onClick={back}><Icon name="left" size={20} />Back</button>
    <h3>On this device</h3>
    {deviceSources.map(item => <SourceRow key={item.id} label={item.label} note={item.note} available={item.available}
      checked={item.id === 'yours' ? sources.yours : item.id === 'atlas' ? sources.atlas : item.id === 'openFoodFacts' ? sources.openFoodFacts : false}
      onChange={item.available ? (checked => {
        if (item.id === 'yours' || item.id === 'atlas' || item.id === 'openFoodFacts') {
          const next = { ...sources, [item.id]: checked }
          setSources(next)
          void savePrefs(next)
        }
      }) : undefined} />)}
    <h3>Online catalog</h3>
    {catalogSources.map(item => <SourceRow key={item.id} label={item.label} note={item.note} available={false} checked={false} />)}
    <p className="form-note">National catalogues stay off in this build. None turn on for a language or region, because those datasets are not included.</p>
  </div>
  if (view === 'detail' && selection) {
    const favorite = favorites.some(item => item.name.toLowerCase() === selection.name.toLowerCase())
    return <>
      <button type="button" className="sheet-back" aria-label="Back to search" onClick={back}><Icon name="left" size={20} />Back</button>
      <label>Meal group<select value={slot} onChange={event => setSlot(event.target.value as MealSlot)}>
        {mealSlots.map(item => <option key={item} value={item}>{slotLabels[item]}</option>)}
      </select></label>
      {selection.food && <FoodPhoto photo={selection.photo} onChange={async photo => {
        const next = { ...selection.food!, ...(photo ? { photo } : {}) }
        if (!photo) delete next.photo
        if (await saveFood(next)) setSelection({ ...selection, photo, food: next })
      }} />}
      <FoodDetail name={selection.name} source={selection.source} serving={selection.serving} base={selection.values}
        targets={targets} logging favorite={favorite}
        onFavorite={() => void saveFavorite(favorite ? undefined : { id: uid(), name: selection.name, serving: selection.serving, ...selection.values }, selection.name)}
        onLog={values => void commit(selection.name, values, selection.photo, selection.source === 'Open Food Facts' ? 'facts' : undefined)} />
    </>
  }

  const needle = query.trim().toLowerCase()
  const yours = foods.filter(item => sourceEnabled('yours', sources) && item.name.toLowerCase().includes(needle))
  const atlas = examples.filter(item => sourceEnabled('atlas', sources) && !foods.some(food => food.id === item.id) && item.name.toLowerCase().includes(needle))
  const recipeHits = recipes.filter(item => item.name.toLowerCase().includes(needle))
  const factHits = sourceEnabled('facts', sources) ? remote.filter(item => item.name.toLowerCase().includes(needle)) : []
  const recent = recentMeals(meals)
  function openFood(item: Food, source: string, bundled = false) {
    setSelection({ kind: 'food', name: item.name, serving: item.serving, source, values: item, photo: item.photo, food: bundled ? undefined : item, bundled })
    setView('detail')
  }
  return <div className="nutrition-sheet-stack">
    <div className="search-tabs" role="tablist" aria-label="Food library">
      {tabs.map(item => <button type="button" key={item} role="tab" aria-selected={tab === item} onClick={() => { setTab(item); if (item === 'Custom') setView('food'); else if (item === 'Quick add') setView('list') }}>{item}</button>)}
    </div>
    {tab === 'Quick add' && <QuickAdd day={day} slot={slot} setSlot={setSlot} busy={busy} save={(name, values) => commit(name, values)} />}
    {tab !== 'Quick add' && <>
      <div className="search-tools">
        <label>Search foods and recipes<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try oats or rice" /></label>
        <button type="button" className="icon-button" aria-label="Search sources" onClick={() => setView('sources')}><Icon name="sliders" size={18} /></button>
        <button type="button" className="icon-button" aria-label="Scan barcode" onClick={scan}><Icon name="camera" size={18} /></button>
        <button type="button" className="icon-button" aria-label="Barcode" onClick={scan}><Icon name="barcode" size={18} /></button>
      </div>
      <div className="nutrition-actions">
        <button className="secondary" onClick={() => setView('food')} aria-label="New custom food">Create food</button>
        <button className="secondary" onClick={() => setView('recipe')}>New recipe</button>
      </div>
    </>}
    {tab === 'Search' && <>
      {remoteNote && <p className="form-note">{remoteNote}</p>}
      {!yours.length && !atlas.length && !recipeHits.length && !factHits.length && <p className="form-note">No foods or recipes match.</p>}
      {yours.map(item => <FoodRow key={item.id} name={item.name} detail={item.serving} photo={item.photo}
        onOpen={() => openFood(item, 'Your food')} onLog={() => void commit(item.name, item, item.photo)}
        onEdit={() => { setSelection({ kind: 'food', name: item.name, serving: item.serving, source: 'Your food', values: item, food: item }); setView('food') }}
        onDelete={() => { setSelection({ kind: 'food', name: item.name, serving: item.serving, source: 'Your food', values: item, food: item }); setView('delete') }} />)}
      {atlas.map(item => <FoodRow key={item.id} name={item.name} detail={item.serving + ' · Example on this device'}
        onOpen={() => openFood(item, 'Atlas food', true)} onLog={() => void commit(item.name, item)} />)}
      {recipeHits.map(item => <FoodRow key={item.id} name={item.name} detail={'Recipe · ' + formatNumber(item.yield) + ' servings'}
        onOpen={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('detail') }}
        onLog={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('log') }}
        onEdit={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('recipe') }}
        onDelete={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('delete') }} />)}
      {factHits.map(item => <FoodRow key={item.id} name={item.name} detail={item.serving + ' · Open Food Facts'}
        onOpen={() => openFood(item, 'Open Food Facts', true)} onLog={() => void commit(item.name, item, undefined, 'facts')} />)}
    </>}
    {tab === 'Recipes' && (recipes.length ? recipes.map(item => <FoodRow key={item.id} name={item.name} detail={formatNumber(item.yield) + ' servings'}
      onOpen={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('detail') }}
      onLog={() => { setSelection({ kind: 'recipe', name: item.name, serving: '1 serving', source: 'Recipe', values: perRecipeServing(item), recipe: item }); setView('log') }} />) : <p className="form-note">No recipes yet.</p>)}
    {tab === 'Favorites' && (favorites.length ? favorites.map(item => <FoodRow key={item.id} name={item.name} detail={item.serving ?? 'Saved favorite'}
      onOpen={() => openFood({ id: item.id, name: item.name, serving: item.serving ?? '1 serving', ...mealValues(item) }, 'Favorite')}
      onLog={() => void commit(item.name, mealValues(item))} />) : <p className="empty-target">No favorites yet. Open a food and tap Favorite.</p>)}
    {tab === 'Recent' && (recent.length ? recent.map(item => <FoodRow key={item.id} name={item.name} detail={formatDate(item.day)}
      onOpen={() => openFood({ id: item.id, name: item.name, serving: '1 serving', ...mealValues(item) }, item.source === 'facts' ? 'Open Food Facts' : 'Logged meal')}
      onLog={() => void commit(item.name, mealValues(item), item.photo, item.source)} />) : <p className="empty-target">Foods you log will show up here for one tap.</p>)}
    {tab === 'Custom' && <p className="form-note">Create a food with the values you know. Leave the rest blank.</p>}
  </div>
}

function SourceRow({ label, note, available, checked, onChange }: {
  label: string; note: string; available: boolean; checked: boolean; onChange?: (checked: boolean) => void
}) {
  return <label className="source-row">
    <span><strong>{label}</strong><small>{note}</small></span>
    <span className="switch">
      <input type="checkbox" role="switch" checked={available && checked} disabled={!available} onChange={event => onChange?.(event.target.checked)} />
      <span className="switch-knob" />
    </span>
  </label>
}

function FoodRow({ name, detail, photo, onOpen, onLog, onEdit, onDelete }: {
  name: string; detail: string; photo?: string; onOpen: () => void; onLog: () => void; onEdit?: () => void; onDelete?: () => void
}) {
  return <div className="nutrition-library-row">
    <button type="button" className="food-search-row" aria-label={name} onClick={onOpen}>
      <FoodThumbnail photo={photo} />
      <span><strong>{name}</strong><small className="form-note">{detail}</small></span>
    </button>
    <div className="nutrition-actions">
      <button className="secondary" aria-label={'Log ' + name} onClick={onLog}>Log</button>
      {onEdit && <button className="text-button" aria-label={'Edit ' + name} onClick={onEdit}>Edit</button>}
      {onDelete && <button className="text-button" aria-label={'Delete ' + name} onClick={onDelete}>Delete</button>}
    </div>
  </div>
}

function QuickAdd({ day, slot, setSlot, busy, save }: {
  day: string; slot: MealSlot; setSlot: (slot: MealSlot) => void; busy: boolean
  save: (name: string, values: FoodValues) => Promise<boolean>
}) {
  const [error, setError] = useState('')
  return <form onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    if (!name) { setError('Enter a name.'); return }
    const values: FoodValues = {}
    for (const key of nutrients) {
      const raw = String(form.get(key) ?? '').trim()
      if (raw) values[key] = Number(raw)
    }
    void save(name, values)
  }}>
    <p className="form-note">Add to {formatDate(day)} without searching.</p>
    <label>Name<input name="name" maxLength={100} required /></label>
    <label>Meal group<select value={slot} onChange={event => setSlot(event.target.value as MealSlot)}>
      {mealSlots.map(item => <option key={item} value={item}>{slotLabels[item]}</option>)}
    </select></label>
    <div className="form-grid">{nutrients.map(key => <label key={key}>{key}<input name={key} type="number" inputMode="decimal" min="0" step="any" /></label>)}</div>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" disabled={busy}>Log</button>
  </form>
}

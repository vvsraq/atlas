import { useState } from 'react'
import { mealTotals, shiftDay, type Meal } from './data'
import { mealSlots, slotLabels, slotOf } from './nutrition/diary'

export function CopyDiary({ initialDestination, meals, copy }: {
  initialDestination: string; meals: Meal[]; copy: (entries: Meal[], destination: string) => Promise<boolean>
}) {
  const [source, setSource] = useState(() => shiftDay(initialDestination, -1))
  const [destination, setDestination] = useState(initialDestination)
  const [scope, setScope] = useState('day')
  const [busy, setBusy] = useState(false)
  const sameDay = Boolean(source && source === destination)
  const selected = meals.filter(meal => meal.day === source && (scope === 'day' || slotOf(meal) === scope))
  const calories = mealTotals(selected).calories

  return <form onSubmit={async event => {
    event.preventDefault()
    if (!destination || sameDay || !selected.length || busy) return
    setBusy(true)
    if (!await copy(selected, destination)) setBusy(false)
  }}>
    <p className="sheet-copy">Meals already on the destination date stay in the diary.</p>
    <label>Copy from
      <input type="date" min="0001-01-01" max="9999-12-31" value={source} onChange={event => setSource(event.target.value)} required />
    </label>
    <label>Copy to
      <input type="date" min="0001-01-01" max="9999-12-31" value={destination} onChange={event => setDestination(event.target.value)} required />
    </label>
    <label>What to copy<select value={scope} onChange={event => setScope(event.target.value)}>
      <option value="day">All meals</option>
      {mealSlots.map(slot => <option key={slot} value={slot}>{slotLabels[slot]}</option>)}
    </select></label>
    {selected.length ? <>
      <p className="form-note">{selected.length} {selected.length === 1 ? 'entry' : 'entries'}{calories > 0 ? ` · ${calories.toLocaleString('en-US')} kcal` : ''}</p>
      <ul className="copy-meals">{selected.map(meal => <li key={meal.id}>{meal.name} <small>{slotLabels[slotOf(meal)]}</small></li>)}</ul>
    </> : <p role="status" className="form-note">No meals to copy from this selection.</p>}
    {sameDay && <p className="form-note" role="status">Choose a different date to copy to.</p>}
    <button className="primary" disabled={!destination || sameDay || !selected.length || busy}>Copy to selected date</button>
  </form>
}

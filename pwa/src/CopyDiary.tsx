import { useState } from 'react'
import { formatDate, mealTotals, shiftDay, type Meal } from './data'
import { mealSlots, slotLabels, slotOf } from './nutrition/diary'

export function CopyDiary({ destination, meals, copy }: {
  destination: string; meals: Meal[]; copy: (entries: Meal[]) => Promise<boolean>
}) {
  const [date, setDate] = useState(() => shiftDay(destination, -1))
  const [scope, setScope] = useState('day')
  const [busy, setBusy] = useState(false)
  const selected = date && date < destination ? meals.filter(meal => meal.day === date && (scope === 'day' || slotOf(meal) === scope)) : []
  const calories = mealTotals(selected).calories

  return <form onSubmit={async event => {
    event.preventDefault()
    if (!selected.length || busy) return
    setBusy(true)
    if (!await copy(selected)) setBusy(false)
  }}>
    <p className="sheet-copy">Add copies to {formatDate(destination)}. Meals already on that day stay in the diary.</p>
    <label>Copy from
      <input type="date" max={shiftDay(destination, -1)} value={date} onChange={event => setDate(event.target.value)} required />
    </label>
    <label>What to copy<select value={scope} onChange={event => setScope(event.target.value)}>
      <option value="day">All meals</option>
      {mealSlots.map(slot => <option key={slot} value={slot}>{slotLabels[slot]}</option>)}
    </select></label>
    {selected.length ? <>
      <p className="form-note">{selected.length} {selected.length === 1 ? 'entry' : 'entries'}{calories > 0 ? ` · ${calories.toLocaleString('en-US')} kcal` : ''}</p>
      <ul className="copy-meals">{selected.map(meal => <li key={meal.id}>{meal.name} <small>{slotLabels[slotOf(meal)]}</small></li>)}</ul>
    </> : <p role="status" className="form-note">No meals to copy from this selection.</p>}
    <button className="primary" disabled={!selected.length || busy}>Copy to this day</button>
  </form>
}

import { useMemo, useState } from 'react'
import { formatNumber, nutrients, type Totals } from './data'
import { scaleFood, type FoodValues } from './nutrition/savedFoods'
import { microDefs, type MicroKey, type Micros } from './nutrition/micronutrients'
import { impactPercent, macroKeys, servingsForGoal, type EffectiveTargets } from './nutrition/targets'
import { Icon } from './scene'

export function parseMeasure(serving: string): { quantity: number; unit: 'g' | 'ml' } | undefined {
  const match = /(\d+(?:\.\d+)?)\s*(g|ml)\b/i.exec(serving)
  if (!match) return
  const quantity = Number(match[1])
  if (!(quantity > 0)) return
  return { quantity, unit: match[2].toLowerCase() as 'g' | 'ml' }
}

const macroMeta = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
] as const

export function FoodDetail({
  name, source, serving, base, targets, logging, favorite, onFavorite, onLog,
}: {
  name: string
  source: string
  serving: string
  base: FoodValues
  targets: EffectiveTargets
  logging?: boolean
  favorite?: boolean
  onFavorite?: () => void
  onLog?: (values: FoodValues) => void
}) {
  const measure = parseMeasure(serving)
  const [unit, setUnit] = useState(measure ? measure.unit : 'serving')
  const [amount, setAmount] = useState(measure ? String(measure.quantity) : '1')
  const quantity = Number(amount)
  const factor = !Number.isFinite(quantity) || quantity <= 0 ? 0
    : unit === 'serving' || !measure ? quantity : quantity / measure.quantity
  const scaled = useMemo(() => scaleFood(base, factor || 0), [base, factor])
  const anyGoal = macroKeys.some(key => targets[key] !== undefined)
  const portionChoices = [
    ...macroMeta.filter(item => base[item.key] !== undefined && targets[item.key] !== undefined).map(item => ({
      id: item.key, label: item.label, per: base[item.key], goal: targets[item.key], unit: item.unit,
    })),
    ...microDefs.filter(item => base.micros?.[item.key] !== undefined && targets.micros[item.key] !== undefined).map(item => ({
      id: item.key, label: item.label, per: base.micros?.[item.key], goal: targets.micros[item.key], unit: item.unit,
    })),
  ]
  const [portionKey, setPortionKey] = useState<string>(portionChoices[0]?.id ?? '')
  const choice = portionChoices.find(item => item.id === portionKey) ?? portionChoices[0]
  const solved = choice ? servingsForGoal(choice.per, choice.goal) : undefined

  function applyPortion() {
    if (solved === undefined) return
    if (measure && unit !== 'serving') setAmount(String(Number((solved * measure.quantity).toFixed(2))))
    else {
      setUnit('serving')
      setAmount(String(Number(solved.toFixed(2))))
    }
  }

  return <div className="food-detail">
    <div className="food-detail-head">
      <h3>{name}</h3>
      <span className="chip">{source}</span>
      {onFavorite && <button type="button" className="favorite-toggle" aria-pressed={favorite} aria-label={favorite ? 'Favorited' : 'Favorite'} onClick={onFavorite}><Icon name={favorite ? 'heartFilled' : 'heart'} size={22} /></button>}
    </div>
    <div className="macro-hero" aria-label="Calories and macros">
      {macroMeta.map(item => <div key={item.key}>
        <strong>{scaled[item.key] === undefined ? '—' : formatNumber(scaled[item.key]!)}</strong>
        <span>{item.label}</span>
      </div>)}
    </div>
    <section aria-label="Impact on targets">
      <h3>Impact on targets</h3>
      {!anyGoal
        ? <p className="empty-target">No goals yet. Set your own to see how this portion counts toward them.</p>
        : <div className="impact-list">
          {macroMeta.map(item => {
            const goal = targets[item.key]
            const amountValue = scaled[item.key]
            const percent = impactPercent(amountValue, goal)
            return <div className="impact-row" key={item.key}>
              <div className="impact-meta">
                <strong>{item.label}</strong>
                <span>{amountValue === undefined ? 'Not listed' : formatNumber(amountValue)}{goal ? ` / ${formatNumber(goal)} ${item.unit}` : ''}</span>
                {percent !== undefined ? <b className="chip">{percent}%</b> : <b className="chip quiet">No goal</b>}
              </div>
              <span className="thin-bar" data-empty={goal === undefined || undefined}><span style={{ width: Math.min(percent ?? 0, 100) + '%' }} /></span>
            </div>
          })}
        </div>}
    </section>
    <NutrientGrid micros={scaled.micros} targets={targets} />
    <section aria-label="Portion for a target">
      <h3>Portion for a target</h3>
      {!portionChoices.length
        ? <p className="empty-target">Set a goal for a nutrient this food lists. The portion is solved from that goal.</p>
        : <>
          <label>Nutrient<select value={choice?.id} onChange={event => setPortionKey(event.target.value)}>
            {portionChoices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select></label>
          {solved !== undefined && choice && <p className="form-note">{formatNumber(Number(solved.toFixed(2)))} servings of this food match the {choice.label.toLowerCase()} goal you set ({formatNumber(choice.goal!)} {choice.unit}).</p>}
          {logging && solved !== undefined && <button type="button" className="secondary" onClick={applyPortion}>Use this portion</button>}
        </>}
    </section>
    {logging && <>
      <div className="serving-row">
        <label>Serving size
          <select value={unit} onChange={event => setUnit(event.target.value)}>
            <option value="serving">{serving || 'serving'}</option>
            {measure && <option value={measure.unit}>{measure.unit}</option>}
          </select>
        </label>
        <label>Amount
          <input value={amount} onChange={event => setAmount(event.target.value)} inputMode="decimal" type="number" min="0" step="any" />
        </label>
      </div>
      <p className="form-note">= {Number.isFinite(quantity) ? formatNumber(quantity) : '0'} {unit === 'serving' ? 'servings' : unit} total</p>
      <button type="button" className="primary food-log" disabled={!factor} onClick={() => onLog?.(scaled)}>Log</button>
    </>}
  </div>
}

export function NutrientGrid({ micros, targets }: { micros?: Micros; targets: EffectiveTargets }) {
  return <section aria-label="Key nutrients">
    <h3>Key nutrients</h3>
    <div className="nutrient-grid">
      {microDefs.map(item => {
        const amount = micros?.[item.key as MicroKey]
        const goal = targets.micros[item.key as MicroKey]
        const percent = impactPercent(amount, goal)
        return <div key={item.key}>
          <div className="nutrient-line">
            <strong>{item.label}</strong>
            <span>{amount === undefined ? 'N/A' : percent !== undefined ? percent + '%' : formatNumber(amount) + ' ' + item.unit}</span>
          </div>
          {percent !== undefined && <>
            <span className="thin-bar"><span style={{ width: Math.min(percent, 100) + '%' }} /></span>
            <small>{formatNumber(amount!)} {item.unit}</small>
          </>}
        </div>
      })}
    </div>
    <p className="form-note">Amounts are what the food lists. A percent appears only for a goal you typed.</p>
  </section>
}

export function mealValues(meal: Partial<Totals> & { micros?: Micros }): FoodValues {
  const values: FoodValues = {}
  for (const key of nutrients) if (meal[key] !== undefined) values[key] = meal[key]
  if (meal.micros) values.micros = meal.micros
  return values
}

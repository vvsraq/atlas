import { useState } from 'react'
import { formatNumber } from './data'
import { microDefs, microGroups, type Micros } from './nutrition/micronutrients'
import {
  gramsFromShown, macroEnergy, macroKeys, massKeys, shownFromGrams, spanTarget,
  type MacroKey, type MacroMode, type MacroPlan, type MacroSpan, type MassBasis, type MassKey, type TargetOverrides,
} from './nutrition/targets'

const trim = (value: number) => String(Number(value.toFixed(2)))
const emptySpan = (basis: MassBasis = 'g'): MacroSpan => ({ mode: 'exact', basis })

function fromSaved(span: MacroSpan | undefined, fallback: number): MacroSpan {
  if (span) return span
  if (fallback > 0) return { mode: 'exact', basis: 'g', exact: fallback }
  return emptySpan()
}

export function MacroTargetsForm({
  plan, overrides, goals, loggedWeight, onSave,
}: {
  plan?: MacroPlan
  overrides?: TargetOverrides
  goals: Record<MacroKey, number>
  loggedWeight?: number
  onSave: (plan: MacroPlan | undefined, overrides: TargetOverrides | undefined, goals: Record<MacroKey, number>) => void
}) {
  const [weight, setWeight] = useState(plan?.weightKg ? trim(plan.weightKg) : '')
  const [rows, setRows] = useState<Record<MacroKey, MacroSpan>>(() => ({
    calories: fromSaved(plan?.calories, overrides?.calories ?? goals.calories),
    protein: fromSaved(plan?.protein, overrides?.protein ?? goals.protein),
    carbs: fromSaved(plan?.carbs, overrides?.carbs ?? goals.carbs),
    fat: fromSaved(plan?.fat, overrides?.fat ?? goals.fat),
  }))
  const [micros, setMicros] = useState<Partial<Record<string, string>>>(() =>
    Object.fromEntries(microDefs.map(item => [item.key, overrides?.micros?.[item.key] ? trim(overrides.micros[item.key]!) : ''])))
  const [error, setError] = useState('')
  const weightKg = Number(weight)
  const usableWeight = weight.trim() !== '' && Number.isFinite(weightKg) && weightKg > 0 && weightKg <= 500 ? weightKg : undefined
  const grams = {
    protein: spanTarget(rows.protein),
    carbs: spanTarget(rows.carbs),
    fat: spanTarget(rows.fat),
  }
  const energy = macroEnergy(grams)
  const calorieGoal = spanTarget(rows.calories)
  const anyGoal = macroKeys.some(key => spanTarget(rows[key]) !== undefined)

  function patch(key: MacroKey, next: Partial<MacroSpan>) {
    setRows(current => ({ ...current, [key]: { ...current[key], ...next } }))
  }

  function show(key: MassKey, gramsValue: number | undefined) {
    if (gramsValue === undefined) return ''
    const basis = rows[key].basis
    const shown = shownFromGrams(basis, usableWeight, gramsValue)
    return shown === undefined ? '' : trim(shown)
  }

  function commitShown(key: MassKey, field: 'exact' | 'low' | 'high', raw: string) {
    if (raw.trim() === '') {
      patch(key, { [field]: undefined })
      return
    }
    const shown = Number(raw)
    const gramsValue = gramsFromShown(rows[key].basis, usableWeight, shown)
    if (gramsValue === undefined) {
      setError(rows[key].basis === 'g' ? 'Enter a number greater than zero.' : 'Enter a body weight before using grams per kilogram or per pound.')
      return
    }
    setError('')
    patch(key, { [field]: gramsValue })
  }

  function setBasis(key: MassKey, basis: MassBasis) {
    if ((basis === 'perKg' || basis === 'perLb') && usableWeight === undefined) {
      setError('Enter a body weight before using grams per kilogram or per pound.')
      return
    }
    setError('')
    patch(key, { basis })
  }

  return <form onSubmit={event => {
    event.preventDefault()
    if (weight.trim() !== '' && usableWeight === undefined) {
      setError('Body weight must be between 0 and 500 kg.')
      return
    }
    const nextPlan: MacroPlan = {}
    const nextGoals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
    if (usableWeight) nextPlan.weightKg = Number(usableWeight.toFixed(2))
    for (const key of macroKeys) {
      const span = rows[key]
      if (span.mode === 'exact') {
        if (span.exact === undefined) continue
        if (span.exact <= 0 || span.exact > 100_000) { setError('Goals must be greater than zero.'); return }
        nextPlan[key] = { mode: 'exact', basis: key === 'calories' ? 'g' : span.basis, exact: Number(span.exact.toFixed(2)) }
        nextGoals[key] = nextPlan[key]!.exact!
      } else {
        if (span.low === undefined && span.high === undefined) continue
        if (span.low === undefined || span.high === undefined || span.low > span.high) {
          setError('A range needs a low and a high, with the low first.')
          return
        }
        nextPlan[key] = {
          mode: 'range', basis: key === 'calories' ? 'g' : span.basis,
          low: Number(span.low.toFixed(2)), high: Number(span.high.toFixed(2)),
        }
        nextGoals[key] = nextPlan[key]!.high!
      }
    }
    const nextMicros: Micros = {}
    for (const item of microDefs) {
      const raw = micros[item.key]?.trim() ?? ''
      if (!raw) continue
      const value = Number(raw)
      if (!Number.isFinite(value) || value <= 0 || value > 100_000) { setError('Nutrient goals must be greater than zero.'); return }
      nextMicros[item.key] = value
    }
    const override: TargetOverrides = {}
    for (const key of macroKeys) if (nextGoals[key] > 0) override[key] = nextGoals[key]
    if (Object.keys(nextMicros).length) override.micros = nextMicros
    const planSaved = nextPlan.weightKg !== undefined || macroKeys.some(key => nextPlan[key])
    onSave(planSaved ? nextPlan : undefined, Object.keys(override).length ? override : undefined, nextGoals)
  }}>
    <div className="macro-summary" role="status">
      {!anyGoal && !energy.total
        ? <p>No goals yet. Type the calories and macros you want. Atlas does not choose them.</p>
        : <>
          <div className="macro-summary-line">
            <span>Macro calories</span>
            <strong>
              {energy.total ? formatNumber(Math.round(energy.total)) : '0'}
              {calorieGoal ? ` / ${formatNumber(calorieGoal)} kcal` : ' kcal'}
            </strong>
          </div>
          {energy.total ? <div className="macro-split" aria-hidden="true">
            {massKeys.map(key => energy[key] ? <span key={key} className={'split-' + key} style={{ flex: energy[key] }} /> : null)}
          </div> : null}
          <p>{energy.total
            ? `${formatNumber(Math.round(energy.total))} kcal from the macros you entered${calorieGoal ? `, next to the ${formatNumber(calorieGoal)} kcal goal you set` : ''}. Protein and carbs use 4 kcal per gram. Fat uses 9.`
            : 'No macro grams yet.'}
          </p>
        </>}
    </div>
    <label>Body weight for g/kg and g/lb (kg)
      <input value={weight} onChange={event => setWeight(event.target.value)} inputMode="decimal" type="number" min="0" max="500" step="any" />
    </label>
    {loggedWeight !== undefined && <button type="button" className="text-button" onClick={() => setWeight(trim(loggedWeight))}>
      Use logged weight ({formatNumber(loggedWeight)} kg)
    </button>}
    <MacroRow title="Calories" unit="kcal" span={rows.calories} weightKg={usableWeight}
      onPatch={next => patch('calories', next)} calories />
    {massKeys.map(key => <MacroRow key={key} title={key[0].toUpperCase() + key.slice(1)} unit={rows[key].basis === 'perKg' ? 'g/kg' : rows[key].basis === 'perLb' ? 'g/lb' : 'g'}
      span={rows[key]} weightKg={usableWeight} energy={energy[key]} energyTotal={energy.total} calorieGoal={calorieGoal}
      shown={field => show(key, rows[key][field])}
      onShown={(field, raw) => commitShown(key, field, raw)}
      onPatch={next => patch(key, next)} onBasis={basis => setBasis(key, basis)} />)}
    <details className="micro-fields">
      <summary>Vitamin and mineral goals</summary>
      <p className="form-note">Optional. Blank means no goal. Atlas does not fill these in.</p>
      {microGroups.map(group => <div key={group}>
        <h3>{group}</h3>
        <div className="form-grid">{microDefs.filter(item => item.group === group).map(item =>
          <label key={item.key}>{item.label} ({item.unit})
            <input value={micros[item.key] ?? ''} onChange={event => setMicros(current => ({ ...current, [item.key]: event.target.value }))}
              inputMode="decimal" type="number" min="0" step="any" />
          </label>)}
        </div>
      </div>)}
    </details>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="primary" type="submit">Save goals</button>
  </form>
}

function MacroRow({
  title, unit, span, weightKg, energy, energyTotal, calorieGoal, calories, shown, onShown, onPatch, onBasis,
}: {
  title: string
  unit: string
  span: MacroSpan
  weightKg?: number
  energy?: number
  energyTotal?: number
  calorieGoal?: number
  calories?: boolean
  shown?: (field: 'exact' | 'low' | 'high') => string
  onShown?: (field: 'exact' | 'low' | 'high', raw: string) => void
  onPatch: (next: Partial<MacroSpan>) => void
  onBasis?: (basis: MassBasis) => void
}) {
  const display = (field: 'exact' | 'low' | 'high') => shown ? shown(field) : (span[field] ? trim(span[field]!) : '')
  const write = (field: 'exact' | 'low' | 'high', raw: string) => {
    if (onShown) onShown(field, raw)
    else onPatch({ [field]: raw.trim() === '' ? undefined : Number(raw) })
  }
  const sliderMax = calories ? 8000 : span.basis === 'perKg' ? 6 : span.basis === 'perLb' ? 3 : title === 'Carbs' ? 800 : 400
  const share = energy !== undefined && energyTotal ? Math.round(energy / energyTotal * 100) : undefined
  const perWeight = !calories && weightKg && spanTarget(span)
    ? shownFromGrams(span.basis === 'perLb' ? 'perLb' : 'perKg', weightKg, spanTarget(span)!)
    : undefined
  return <fieldset className="macro-row">
    <legend>{title}</legend>
    <div className="macro-row-head">
      <strong>{title}</strong>
      {energy !== undefined && <span className="chip">{formatNumber(Math.round(energy))} kcal</span>}
      {share !== undefined && <span className="chip">{share}%</span>}
    </div>
    {!calories && <div className="segmented" role="radiogroup" aria-label={title + ' units'}>
      {([['g', 'g'], ['perKg', 'g/kg'], ['perLb', 'g/lb']] as const).map(([basis, label]) =>
        <label key={basis}><input type="radio" name={title + '-basis'} checked={span.basis === basis} onChange={() => onBasis?.(basis)} />{label}</label>)}
    </div>}
    <div className="segmented" role="radiogroup" aria-label={title + ' exact or range'}>
      {(['exact', 'range'] as MacroMode[]).map(mode =>
        <label key={mode}><input type="radio" name={title + '-mode'} checked={span.mode === mode} onChange={() => onPatch({ mode })} />{mode === 'exact' ? 'Exact' : 'Range'}</label>)}
    </div>
    {span.mode === 'exact'
      ? <NumberSlider label={title} unit={unit} value={display('exact')} max={sliderMax} onChange={raw => write('exact', raw)} />
      : <>
        <NumberSlider label={title + ' low'} unit={unit} value={display('low')} max={sliderMax} onChange={raw => write('low', raw)} />
        <NumberSlider label={title + ' high'} unit={unit} value={display('high')} max={sliderMax} onChange={raw => write('high', raw)} />
      </>}
    {!calories && weightKg && perWeight !== undefined && span.basis === 'g' &&
      <p className="form-note">{trim(spanTarget(span)!)} g is {trim(perWeight)} g per kg of the {trim(weightKg)} kg you entered.</p>}
    {!calories && energy !== undefined && calorieGoal &&
      <p className="form-note">{formatNumber(Math.round(energy))} kcal is {Math.round(energy / calorieGoal * 100)}% of the {formatNumber(calorieGoal)} kcal goal you set.</p>}
    {span.basis !== 'g' && !weightKg && <p className="form-note">Enter a body weight to convert {unit}.</p>}
  </fieldset>
}

function NumberSlider({ label, unit, value, max, onChange }: {
  label: string; unit: string; value: string; max: number; onChange: (value: string) => void
}) {
  const [text, setText] = useState(value)
  const [focused, setFocused] = useState(false)
  if (!focused && text !== value) setText(value)
  const numeric = Number(text)
  const slider = Number.isFinite(numeric) && numeric > 0 ? Math.min(numeric, max) : 0
  return <div className="number-slider">
    <label>{label}
      <input value={text} onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); onChange(text) }}
        onChange={event => { setText(event.target.value); onChange(event.target.value) }} inputMode="decimal" type="number" min="0" step="any" />
    </label>
    <span className="slider-unit">{unit}</span>
    <input className="goal-slider" type="range" min="0" max={max} step={max > 20 ? 1 : 0.1} value={slider}
      aria-label={label + ' slider'} onChange={event => { setText(event.target.value); onChange(event.target.value) }} />
  </div>
}

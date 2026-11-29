import { formatNumber as fmt, type Meal, type Totals } from './data'
import { asset, Icon, SectionTitle } from './scene'
import { barPercent, energySummary, groupBySlot, slotLabels, type MealSlot } from './nutrition/diary'
import { microDefs, microGroups, microTotals, type MicroKey } from './nutrition/micronutrients'
import { type EffectiveTargets } from './nutrition/targets'

const macroRows = [{ key: 'protein', title: 'Protein' }, { key: 'carbs', title: 'Carbs' }, { key: 'fat', title: 'Fat' }] as const

function Bar({ value, empty }: { value: number; empty?: boolean }) {
  return <span className="bar" data-empty={empty || undefined} aria-hidden="true"><span style={{ width: value + '%' }} /></span>
}

export function EnergyPanel({ totals, targets, burned, openTargets }: {
  totals: Totals; targets: EffectiveTargets; burned?: number; openTargets: () => void
}) {
  const energy = energySummary(totals.calories, targets.calories, burned)
  const source = energy.target === undefined ? undefined : targets.source.calories
  return <section className="panel energy" aria-label="Energy">
    <SectionTitle title="Energy" />
    <dl className="energy-grid">
      <div><dt>Consumed</dt><dd>{fmt(energy.consumed)}<small> kcal</small></dd></div>
      <div><dt>Target</dt><dd>{energy.target === undefined ? 'Not set' : <>{fmt(energy.target)}<small> kcal</small></>}</dd></div>
      {energy.burned !== undefined && <div><dt>Burned</dt><dd>{fmt(energy.burned)}<small> kcal</small></dd></div>}
      {energy.target !== undefined && (energy.over !== undefined
        ? <div><dt>Over by</dt><dd>{fmt(energy.over)}<small> kcal</small></dd></div>
        : <div><dt>Remaining</dt><dd>{fmt(energy.remaining!)}<small> kcal</small></dd></div>)}
    </dl>
    <Bar value={barPercent(energy.consumed, energy.target)} empty={energy.target === undefined} />
    {energy.target === undefined
      ? <p className="form-note">Add your height, weight, age and activity to see an estimated target.</p>
      : <p className="form-note">{source === 'calculated' ? 'Estimated from your measurements. ' : source === 'edited' ? 'Edited target. ' : ''}Not medical advice.</p>}
    <button className="text-button" onClick={openTargets}>{energy.target === undefined ? 'Set up targets' : 'Edit targets'}</button>
  </section>
}

export function MacroBars({ totals, targets, open }: { totals: Totals; targets: EffectiveTargets; open: () => void }) {
  return <section className="panel macro-bars" aria-label="Macros">
    <SectionTitle title="Macros" onClick={open} action="Daily totals" />
    <ul className="bar-list">
      {macroRows.map(({ key, title }) => {
        const target = targets[key]
        return <li key={key}>
          <div className="bar-line"><strong>{title}</strong>
            <span>{fmt(totals[key])} g{target !== undefined && <> / {fmt(target)} g · {barPercent(totals[key], target)}%</>}</span></div>
          <Bar value={barPercent(totals[key], target)} empty={target === undefined} />
        </li>
      })}
    </ul>
  </section>
}

function MealRow({ meal, open }: { meal: Meal; open: (meal: Meal) => void }) {
  const detail = macroRows.filter(({ key }) => meal[key] !== undefined)
    .map(({ key }) => (key === 'fat' ? 'F' : key[0].toUpperCase()) + ' ' + fmt(meal[key]!) + ' g').join(' • ')
  return <button className="meal" onClick={() => open(meal)}>
    {meal.photo ? <img src={asset(meal.photo)} alt="" /> : <span className="meal-placeholder"><Icon name={meal.source === 'barcode' ? 'camera' : 'nutrition'} size={23} /></span>}
    <span className="meal-text"><strong>{meal.name}</strong>
      {meal.calories !== undefined && <span>{fmt(meal.calories)} kcal</span>}
      {detail && <small>{detail}</small>}
      {meal.source === 'barcode' && <small>Scanned product</small>}</span>
    <Icon name="right" size={18} />
  </button>
}

export function DiaryMeals({ meals, openMeals, openMeal, add, openSavedFoods, openCopy }: {
  meals: Meal[]; openMeals: () => void; openMeal: (meal: Meal) => void; add: (slot: MealSlot) => void
  openSavedFoods: () => void; openCopy: () => void
}) {
  return <section className="panel list meals diary" aria-label="Diary">
    <SectionTitle title="Meals" onClick={openMeals} />
    <div className="nutrition-actions">
      <button className="secondary" onClick={openSavedFoods}>Saved foods</button>
      <button className="secondary" onClick={openCopy}>Copy meals</button>
    </div>
    {groupBySlot(meals).map(({ slot, meals: inSlot, totals }) => <div key={slot} className="diary-group" data-slot={slot}>
      <div className="diary-head">
        <h3>{slotLabels[slot]}</h3>
        <span>{inSlot.length ? fmt(totals.calories) + ' kcal' : ''}</span>
        <button className="text-button" onClick={() => add(slot)} aria-label={'Add to ' + slotLabels[slot]}><Icon name="plus" size={16} />Add</button>
      </div>
      {inSlot.length ? inSlot.map(meal => <MealRow key={meal.id} meal={meal} open={openMeal} />) : <p className="diary-empty">Nothing logged.</p>}
    </div>)}
  </section>
}

export function MicroPanel({ meals, targets, openTargets }: { meals: Meal[]; targets: EffectiveTargets; openTargets: () => void }) {
  const totals = microTotals(meals)
  const any = Object.keys(totals).length > 0
  const hasTargets = Object.keys(targets.micros).length > 0
  return <section className="panel micro-panel" aria-label="Vitamins and minerals">
    <SectionTitle title="Vitamins and minerals" />
    {!any ? <p className="diary-empty">No vitamin or mineral data for this day. Scanned products list what Open Food Facts provides, and you can enter values on any meal.</p>
      : <p className="form-note">“No data” means no logged food listed that nutrient. It is not zero.</p>}
    {any && microGroups.map(group => <div key={group} className="micro-group">
      <h3>{group}</h3>
      <ul className="bar-list">
        {microDefs.filter(item => item.group === group).map(item => {
          const total = totals[item.key as MicroKey]
          const target = targets.micros[item.key as MicroKey]
          if (!total) return <li key={item.key} className="no-data">
            <div className="bar-line"><strong>{item.label}</strong><span>No data</span></div><Bar value={0} empty /></li>
          const percent = target ? Math.round(total.amount / target * 100) : undefined
          return <li key={item.key}>
            <div className="bar-line"><strong>{item.label}</strong>
              <span>{fmt(Number(total.amount.toFixed(2)))} {item.unit}{percent !== undefined && <> · {percent}%</>}</span></div>
            <Bar value={barPercent(total.amount, target)} empty={target === undefined} />
            {total.reporting < total.entries && <small className="partial">Listed by {total.reporting} of {total.entries} entries</small>}
          </li>
        })}
      </ul>
    </div>)}
    <p className="form-note">{hasTargets ? 'Percent of an adult reference value. General figures, not personal requirements or medical advice.' : 'Add your measurements to see each value as a percent of a reference value.'}</p>
    {!hasTargets && <button className="text-button" onClick={openTargets}>Set up targets</button>}
  </section>
}

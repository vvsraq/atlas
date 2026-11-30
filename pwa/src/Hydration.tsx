import { useState, type FormEvent } from 'react'
import { formatDate, type DayLog } from './data'
import { barPercent } from './nutrition/diary'
import { fromWaterMl, mlPerGallon, toWaterMl, waterLabel, type HydrationSettings, type HydrationSummary, type WaterUnit } from './nutrition/hydration'
import { SectionTitle } from './scene'

export function HydrationPanel({ hydration, open, settings }: {
  hydration: HydrationSummary; open: () => void; settings: () => void
}) {
  const { totalMl, targetMl, unit, estimated } = hydration
  return <section className="panel hydration" aria-label="Hydration">
    <SectionTitle title="Hydration" />
    <dl className="energy-grid">
      <div><dt>Water logged</dt><dd>{waterLabel(totalMl, unit)}</dd></div>
      <div><dt>{estimated ? 'Estimated target' : 'Target'}</dt><dd>{targetMl ? waterLabel(targetMl, unit) : 'Not set'}</dd></div>
    </dl>
    <span className="bar" data-empty={!targetMl || undefined} aria-hidden="true"><span style={{ width: barPercent(totalMl, targetMl) + '%' }} /></span>
    {targetMl ? <p className="form-note">{Math.round(totalMl / targetMl * 100)}% of target{estimated ? ' · Based on body weight' : ''}</p> : null}
    <div className="nutrition-actions">
      <button className="secondary" onClick={open}>Log water</button>
      <button className="text-button" onClick={settings}>Hydration settings</button>
    </div>
  </section>
}

export function WaterLog({ day, log, hydration, add, remove }: {
  day: string; log: DayLog; hydration: HydrationSummary
  add: (ml: number) => Promise<boolean>; remove: (id?: string) => Promise<boolean>
}) {
  const [amount, setAmount] = useState('')
  const [removeEntry, setRemoveEntry] = useState<{ id?: string }>()
  const [busy, setBusy] = useState(false)
  const { unit, totalMl } = hydration
  const units = unit === 'ml' ? 'mL' : 'fl oz'
  const entries = log.waterEntries ?? []

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const ml = toWaterMl(Number(amount), unit)
    if (busy || !Number.isFinite(ml) || ml <= 0 || ml > 100_000) return
    setBusy(true)
    if (await add(ml)) setAmount('')
    setBusy(false)
  }

  return <div className="nutrition-sheet-stack">
    <p className="sheet-copy">{formatDate(day)} · {waterLabel(totalMl, unit)} logged</p>
    <form onSubmit={save}>
      <label>Amount ({units})
        <input type="number" inputMode="decimal" min={.01} max={Math.floor(fromWaterMl(100_000, unit))}
          step="any" required value={amount} onChange={event => setAmount(event.target.value)} />
      </label>
      <button className="primary" disabled={busy}>Add water</button>
    </form>
    {log.water !== undefined && <div className="nutrition-saved-row">
      <span>{waterLabel(log.water * mlPerGallon, unit)} <small>Earlier daily total</small></span>
      <button className="text-button" onClick={() => setRemoveEntry({})}>Remove earlier total</button>
    </div>}
    {entries.map((entry, index) => <div className="nutrition-saved-row" key={entry.id}>
      <span>{waterLabel(entry.ml, unit)}</span>
      <button className="text-button" aria-label={`Remove water entry ${index + 1}`} onClick={() => setRemoveEntry({ id: entry.id })}>Remove</button>
    </div>)}
    {removeEntry && <div className="confirm">
      <p>Remove this water entry?</p>
      <button className="secondary" disabled={busy} onClick={() => setRemoveEntry(undefined)}>Cancel</button>
      <button className="primary" disabled={busy} onClick={async () => {
        setBusy(true)
        if (await remove(removeEntry.id)) setRemoveEntry(undefined)
        setBusy(false)
      }}>Remove entry</button>
    </div>}
  </div>
}

export function HydrationSettingsForm({ hydration, stored, save }: {
  hydration: HydrationSummary; stored?: HydrationSettings; save: (settings: HydrationSettings) => Promise<boolean>
}) {
  const [unit, setUnit] = useState(hydration.unit)
  const [mode, setMode] = useState(stored?.targetMl === 0 ? 'off' : stored?.targetMl !== undefined ? 'custom' : 'auto')
  const [customMl, setCustomMl] = useState(stored?.targetMl || hydration.targetMl || 0)
  const [typedTarget, setTypedTarget] = useState<string>()
  const [busy, setBusy] = useState(false)
  const units = unit === 'ml' ? 'mL' : 'fl oz'

  return <form onSubmit={async event => {
    event.preventDefault()
    if (busy || mode === 'custom' && !(customMl > 0 && customMl <= 100_000)) return
    setBusy(true)
    if (!await save({ unit, targetMl: mode === 'off' ? 0 : mode === 'custom' ? customMl : undefined })) setBusy(false)
  }}>
    <label>Water units<select value={unit} onChange={event => {
      setUnit(event.target.value as WaterUnit)
      setTypedTarget(undefined)
    }}>
      <option value="oz">Fluid ounces (US)</option><option value="ml">Milliliters</option>
    </select></label>
    <label>Water target<select value={mode} onChange={event => setMode(event.target.value)}>
      <option value="auto">Use saved goal or adult estimate</option><option value="custom">Enter my own</option><option value="off">No target</option>
    </select></label>
    {mode === 'auto' && <p className="form-note">Uses an existing water goal first. With adult body measurements, Atlas can show a rough estimate based on body weight. Your needs vary.</p>}
    {mode === 'custom' && <label>Daily water target ({units})
      <input type="number" inputMode="decimal" min=".01" max={fromWaterMl(100_000, unit)} step="any"
        value={typedTarget ?? (customMl ? Number(fromWaterMl(customMl, unit).toFixed(4)) : '')}
        onChange={event => {
          setTypedTarget(event.target.value)
          setCustomMl(toWaterMl(Number(event.target.value), unit))
        }} required />
    </label>}
    <button className="primary" disabled={busy}>Save hydration settings</button>
  </form>
}

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { decodeBackup, encodeBackup } from './backup'
import { appName } from './brand'
import { dateKey, formatNumber, type Journal, type State } from './data'

async function saveBackup(contents: string) {
  const file = new File([contents], `atlas-backup-${dateKey()}.json`, { type: 'application/json' })
  const share = { files: [file] }
  if (navigator.share && navigator.canShare?.(share)) {
    try {
      await navigator.share(share)
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function countLabel(count: number, label: string) {
  return `${formatNumber(count)} ${label}${count === 1 ? '' : 's'}`
}

function summary(journal: Journal) {
  const days = new Set([
    ...Object.keys(journal.days),
    ...journal.meals.map(meal => meal.day),
    ...journal.workouts.map(workout => workout.day),
  ])
  return [countLabel(journal.meals.length, 'meal'), countLabel(journal.workouts.length, 'workout'), countLabel(days.size, 'day')].join(', ')
}

export function JournalBackup({ readJournal, onRestore }: {
  readJournal: () => State
  onRestore: (backup: State, signal: AbortSignal) => Promise<boolean>
}) {
  const [preview, setPreview] = useState<State>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const operation = useRef<AbortController | null>(null)
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => () => operation.current?.abort(), [])

  async function exportJournal() {
    setError('')
    try {
      await saveBackup(encodeBackup(readJournal()))
    } catch {
      setError(appName + ' could not export a backup. Try again.')
    }
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    setPreview(undefined)
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('Choose an ' + appName + ' backup smaller than 20 MB.')
      setPreview(decodeBackup(await file.text()))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : appName + ' could not read this file.')
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    if (!preview || operation.current) return
    const controller = new AbortController()
    operation.current = controller
    setBusy(true)
    try {
      await onRestore(preview, controller.signal)
    } finally {
      operation.current = null
      setBusy(false)
    }
  }

  if (preview) return (
    <section className="journal-backup" aria-labelledby="restore-heading">
      <h3 id="restore-heading">Restore this backup?</h3>
      <p className="sheet-copy">Restoring replaces both journals, including saved foods, recipes and water entries, along with your profile, goals and journal preferences. Workouts in progress in My Journal and Demo are cleared too.</p>
      <ul className="backup-summary">
        <li>My Journal: {summary(preview.personal)}</li>
        <li>Demo: {summary(preview.sample)}</li>
      </ul>
      <div className="confirm">
        <button type="button" className="secondary" disabled={busy} onClick={() => setPreview(undefined)}>Cancel</button>
        <button type="button" className="primary danger" disabled={busy} onClick={restore}>Restore backup</button>
      </div>
    </section>
  )

  return (
    <section className="journal-backup" aria-label="Journal backup">
      <p className="sheet-copy">Backup files contain your journal and profile. Keep them somewhere private.</p>
      <button type="button" className="secondary" disabled={busy} onClick={exportJournal}>Export backup</button>
      <button type="button" className="secondary" disabled={busy} onClick={() => picker.current?.click()}>Import backup</button>
      <input ref={picker} type="file" accept="application/json,.json" aria-label="Choose backup file" hidden onChange={readFile} />
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

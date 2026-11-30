import { useId, useState } from 'react'
import { Icon } from './scene'
import { isUserPhoto, preparePhoto } from './nutrition/photos'

export function FoodThumbnail({ photo }: { photo?: string }) {
  return isUserPhoto(photo) ? <img className="food-thumbnail" src={photo} alt="Uploaded food photo" aria-hidden="true" />
    : <span className="meal-placeholder" aria-hidden="true"><Icon name="cameraPlus" size={23} /></span>
}

export function FoodPhoto({ photo, onChange }: { photo?: string; onChange: (photo?: string) => void | Promise<void> }) {
  const id = useId()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const existing = isUserPhoto(photo)

  async function change(file: File) {
    setBusy(true)
    setError('')
    try {
      await onChange(await preparePhoto(file))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The photo could not be read.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="food-photo">
    {existing ? <img src={photo} alt="Your food photo" /> : <Icon name="cameraPlus" size={31} />}
    <label className="secondary media-label" htmlFor={id}>{existing ? 'Replace photo' : 'Add photo'}</label>
    <input id={id} type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp" disabled={busy}
      onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void change(file)
      }} />
    {existing ? <button type="button" className="text-button" disabled={busy} onClick={() => { void onChange() }}>Remove photo</button>
      : <small>No photo yet · Optional</small>}
    {busy && <small role="status">Preparing photo…</small>}
    {error && <small className="error" role="alert">{error}</small>}
  </div>
}

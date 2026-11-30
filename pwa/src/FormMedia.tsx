import { useEffect, useId, useState } from 'react'
import { Icon } from './scene'

const types = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
type Clip = { key: string; file: Blob }

function clips(mode: IDBTransactionMode, edit: (store: IDBObjectStore) => IDBRequest) {
  return new Promise<Clip | undefined>((resolve, reject) => {
    const request = indexedDB.open('atlas.os.form-media', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('clips', { keyPath: 'key' })
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Form media storage is busy.'))
    request.onsuccess = () => {
      const database = request.result
      const transaction = database.transaction('clips', mode)
      const result = edit(transaction.objectStore('clips'))
      transaction.oncomplete = () => { database.close(); resolve(result.result as Clip | undefined) }
      transaction.onabort = () => { database.close(); reject(transaction.error) }
    }
  })
}

export function FormMedia({ exercise, demo }: { exercise: string; demo: boolean }) {
  const id = useId()
  const key = (demo ? 'sample:' : 'personal:') + exercise
  const [file, setFile] = useState<Blob>()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    let active = true
    void clips('readonly', store => store.get(key)).then(value => {
      if (active) { setFile(value?.file); setBusy(false) }
    }, () => {
      if (active) { setError('Form media storage is unavailable.'); setBusy(false) }
    })
    return () => { active = false }
  }, [key])
  useEffect(() => {
    if (!file) return
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])

  async function save(next?: File) {
    if (busy) return
    if (next && (!types.includes(next.type) || next.size > 20 * 1024 * 1024)) {
      setError('Choose a photo or video under 20 MB.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await clips('readwrite', store => next ? store.put({ key, file: next }) : store.delete(key))
      setFile(next)
      if (!next) setUrl('')
    } catch {
      setError('The change could not be saved on this device.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="panel list form-media" aria-label="Form media">
    <h2>Form media</h2>
    <p className="form-note">Private on this device. Form media stays outside journal backups.</p>
    {file && url && (file.type.startsWith('video/')
      ? <video src={url} controls playsInline preload="metadata" aria-label="Your form video" />
      : <img src={url} alt="Your form photo" />)}
    <label className="secondary media-label" htmlFor={id}><Icon name="cameraPlus" />{file ? 'Replace photo or video' : 'Upload photo or video'}</label>
    <input id={id} className="visually-hidden" type="file" accept={types.join(',')} disabled={busy} onChange={event => {
      const next = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      if (next) void save(next)
    }} />
    {file && <button className="text-button" disabled={busy} onClick={() => { void save() }}>Remove media</button>}
    {error && <p className="form-note" role="alert">{error}</p>}
  </section>
}

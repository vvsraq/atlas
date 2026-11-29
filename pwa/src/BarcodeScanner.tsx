import { useCallback, useEffect, useRef, useState } from 'react'
import { formatNumber, nutrients, type Totals } from './data'
import { mealSlots, slotForTime, slotLabels, type MealSlot } from './nutrition/diary'
import { microKeys, scaleMicros, type Micros } from './nutrition/micronutrients'
import { makeFrameDecoder } from './nutrition/barcodeCamera'
import { findBarcodeProduct, foodFactsOrigin, normalizeBarcode, scaleNutrients, type BarcodeProduct } from './nutrition/barcodes'
import { Icon } from './scene'

const offlineMessage = 'You’re offline. Product lookup needs internet. Try the barcode again when you’re connected, or log the meal manually.'
const labels = { calories: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat' } as const
const isOffline = () => navigator.onLine === false

function CameraPreview({ detected, stopped }: { detected: (code: string) => void; stopped: (message: string) => void }) {
  const preview = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const video = preview.current!
    let stream: MediaStream | undefined
    let active = true
    let timer: number | undefined
    let detachTracks: (() => void) | undefined

    function release() {
      active = false
      window.clearTimeout(timer)
      detachTracks?.()
      detachTracks = undefined
      stream?.getTracks().forEach(track => track.stop())
      stream = undefined
      video.srcObject = null
    }

    function stop(message: string) {
      if (!active) return
      release()
      stopped(message)
    }

    const cameraEnded = () => stop('The camera stopped. Restart it or enter the barcode below.')
    const pageHidden = () => stop('The camera paused. Restart it or enter the barcode below.')
    const onVisibility = () => {
      if (document.hidden) pageHidden()
    }
    window.addEventListener('pagehide', pageHidden)
    document.addEventListener('visibilitychange', onVisibility)

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop('Camera access is unavailable here. Enter the barcode below.')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        })
        if (!active) {
          // Permission may resolve after the sheet has already closed.
          stream.getTracks().forEach(track => track.stop())
          return
        }
        const tracks = stream.getVideoTracks()
        tracks.forEach(track => track.addEventListener('ended', cameraEnded))
        detachTracks = () => tracks.forEach(track => track.removeEventListener('ended', cameraEnded))
        video.srcObject = stream
        await video.play()
        if (!active) return
        setReady(true)
        const decode = await makeFrameDecoder()
        if (!active) return

        async function scan() {
          if (!active) return
          try {
            if (video.readyState >= 2 && video.videoWidth && video.videoHeight) {
              const raw = await decode(video)
              if (!active) return
              const code = raw && normalizeBarcode(raw)
              if (code) {
                release()
                detected(code)
                return
              }
            }
            timer = window.setTimeout(() => void scan(), 180)
          } catch {
            stop('The scanner couldn’t read this camera. Enter the barcode below.')
          }
        }
        void scan()
      } catch (error) {
        stop(error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
          ? 'Camera access was denied. Enter the barcode below.'
          : 'The camera couldn’t start. Enter the barcode below.')
      }
    }

    void start()
    return () => {
      window.removeEventListener('pagehide', pageHidden)
      document.removeEventListener('visibilitychange', onVisibility)
      release()
    }
  }, [detected, stopped])

  return (
    <div className="barcode-camera">
      <div className="barcode-preview">
        <video ref={preview} autoPlay muted playsInline aria-label="Barcode camera preview" />
        <div className="barcode-guide" aria-hidden="true" />
      </div>
      <p className="form-note" role="status">{ready ? 'Hold the barcode horizontally inside the guide.' : 'Starting camera…'}</p>
    </div>
  )
}

export function BarcodeScanner({ demo, onAdd, onManualMeal }: {
  demo: boolean
  onAdd: (name: string, values: Partial<Totals>, signal: AbortSignal, extra: { slot: MealSlot; micros?: Micros }) => Promise<boolean>
  onManualMeal: () => void
}) {
  const [camera, setCamera] = useState(() => !isOffline())
  const [cameraMessage, setCameraMessage] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState(() => isOffline() ? offlineMessage : '')
  const [busy, setBusy] = useState(false)
  const [product, setProduct] = useState<BarcodeProduct>()
  const [servings, setServings] = useState('1')
  const [saving, setSaving] = useState(false)
  const [slot, setSlot] = useState<MealSlot>(() => slotForTime())
  const barcodeInput = useRef<HTMLInputElement>(null)
  const lookupRequest = useRef<AbortController>(null)
  const saveRequest = useRef<AbortController>(null)

  useEffect(() => () => {
    lookupRequest.current?.abort()
    saveRequest.current?.abort()
  }, [])

  const stopCamera = useCallback((message: string) => {
    setCamera(false)
    setCameraMessage(message)
  }, [])

  const lookup = useCallback(async (input: string) => {
    if (lookupRequest.current || saveRequest.current) return
    setCamera(false)
    setCameraMessage('')
    setProduct(undefined)
    setError('')
    const barcode = normalizeBarcode(input)
    if (!barcode) {
      setError('Enter the 12 or 13 digits printed under a valid UPC-A or EAN-13 barcode.')
      return
    }
    if (isOffline()) {
      setError(offlineMessage)
      return
    }

    const request = new AbortController()
    lookupRequest.current = request
    setBusy(true)
    // Abort long lookups so the manual entry and local meal form remain available.
    const timeout = window.setTimeout(() => {
      request.abort()
      setError('Product lookup took too long. Try again or log the meal manually.')
    }, 10_000)
    try {
      const found = await findBarcodeProduct(barcode, request.signal)
      if (!request.signal.aborted) {
        if (found) {
          setProduct(found)
          setServings('1')
        } else {
          setError('No product found. Check the digits, try another barcode, or log the meal manually.')
        }
      }
    } catch {
      if (!request.signal.aborted) setError(isOffline()
        ? offlineMessage
        : 'Open Food Facts couldn’t be reached. Try again or log the meal manually.')
    } finally {
      window.clearTimeout(timeout)
      if (lookupRequest.current === request) {
        lookupRequest.current = null
        setBusy(false)
      }
    }
  }, [])
  const detected = useCallback((barcode: string) => {
    setCode(barcode)
    void lookup(barcode)
  }, [lookup])

  const quantity = Number(servings)
  const validQuantity = Number.isFinite(quantity) && quantity >= 0.01 && quantity <= 100
  const values = product && scaleNutrients(product.nutrients, validQuantity ? quantity : 1)
  const micros = product?.micros && scaleMicros(product.micros, validQuantity ? quantity : 1)
  const microCount = micros ? microKeys.filter(key => micros[key] !== undefined).length : 0
  const add = async () => {
    if (!product || !values || !validQuantity || saveRequest.current) return
    const request = new AbortController()
    saveRequest.current = request
    setSaving(true)
    const saved = await onAdd(product.name, values, request.signal, { slot, micros: microCount ? micros : undefined })
    if (!request.signal.aborted && !saved) {
      saveRequest.current = null
      setSaving(false)
    }
  }

  return (
    <div className="barcode-scanner">
      <p className="form-note">Sends the barcode to <a href={foodFactsOrigin} target="_blank" rel="noreferrer">Open Food Facts</a>. Camera images and your journal stay on this device.</p>
      {camera && <CameraPreview detected={detected} stopped={stopCamera} />}
      {cameraMessage && <p className="form-note" role="status">{cameraMessage}</p>}
      {!product && (
        <form onSubmit={event => { event.preventDefault(); void lookup(code) }}>
          <label>Barcode
            <input ref={barcodeInput} value={code} type="text" inputMode="numeric" maxLength={30}
              autoComplete="off" spellCheck={false} onChange={event => setCode(event.target.value)} disabled={busy} />
          </label>
          <button type="submit" className="primary" disabled={busy}>Look up barcode</button>
          {camera ? (
            <button type="button" className="text-button" onClick={() => {
              setCamera(false)
              barcodeInput.current?.focus()
            }}>Stop camera and enter barcode</button>
          ) : (
            <button type="button" className="secondary" disabled={busy} onClick={() => {
              setError('')
              setCameraMessage('')
              setCamera(true)
            }}><Icon name="camera" size={18} />Use camera</button>
          )}
        </form>
      )}
      {busy && <p role="status" className="form-note">Looking up barcode…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {product && (
        <form onSubmit={event => { event.preventDefault(); void add() }}>
          <h3>{product.name}</h3>
          <p className="form-note">Serving size: {product.serving}</p>
          {demo && <p className="form-note">This meal will go to the Demo journal’s sample day.</p>}
          <label>Servings
            <input type="number" inputMode="decimal" min="0.01" max="100" step="any" required
              value={servings} onChange={event => setServings(event.target.value)} disabled={saving} />
          </label>
          <label>Meal group
            <select value={slot} onChange={event => setSlot(event.target.value as MealSlot)} disabled={saving}>
              {mealSlots.map(item => <option key={item} value={item}>{slotLabels[item]}</option>)}
            </select>
          </label>
          <dl className="barcode-facts">
            {nutrients.map(key => {
              const value = values?.[key]
              return <div key={key}><dt>{labels[key]}</dt>
                <dd>{value === undefined ? 'Not listed' : formatNumber(value) + (key === 'calories' ? ' kcal' : ' g')}</dd>
              </div>
            })}
          </dl>
          <p className="form-note">{microCount
            ? `${microCount} vitamin and mineral values listed. Anything not listed stays marked as no data.`
            : 'No vitamin or mineral data listed for this product.'}</p>
          <button type="submit" className="primary" disabled={saving || !validQuantity}>Add to today’s log</button>
          <button type="button" className="secondary" disabled={saving} onClick={() => setProduct(undefined)}>Look up another barcode</button>
        </form>
      )}
      <button type="button" className="text-button" disabled={saving} onClick={onManualMeal}>Log meal manually</button>
    </div>
  )
}

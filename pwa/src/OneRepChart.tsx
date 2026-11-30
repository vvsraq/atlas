import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { formatDate, formatNumber, type Workout } from './data'
import {
  brushForRange, changePercent, chartRanges, clampBrush, panBrush, peakOf, seriesForExercise, type ChartRange,
} from './training/oneRepMax'

const width = 342
const height = 168
const left = 36
const right = 332
const top = 16
const bottom = 132

export function OneRepChart({
  workouts, exercise, end, workoutId,
}: {
  workouts: readonly Workout[]
  exercise: string
  end: string
  workoutId?: string
}) {
  const all = useMemo(() => seriesForExercise(workouts, exercise, end), [workouts, exercise, end])
  const focused = useMemo(
    () => workoutId ? seriesForExercise(workouts, exercise, end, workoutId) : [],
    [workouts, exercise, end, workoutId],
  )
  const [scope, setScope] = useState<'all' | 'this'>('all')
  const [range, setRange] = useState<ChartRange>('All')
  const series = scope === 'this' ? focused : all
  const [brush, setBrush] = useState<[number, number]>(() => brushForRange(all, end, 'All'))
  useEffect(() => {
    setBrush(brushForRange(series, end, range))
  }, [series, end, range])
  const visible = series.slice(brush[0], brush[1] + 1)
  const peak = peakOf(visible)
  const current = visible.at(-1)
  const change = changePercent(visible)
  const drag = useRef<'pan' | 'start' | 'end' | null>(null)
  const origin = useRef({ index: 0, brush: [0, 0] as [number, number] })

  function indexAt(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = rect.width ? (event.clientX - rect.left) / rect.width : 0
    return Math.round(Math.min(1, Math.max(0, ratio)) * Math.max(0, series.length - 1))
  }

  function pointerDown(event: PointerEvent<SVGSVGElement>) {
    if (series.length < 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const index = indexAt(event)
    const [start, finish] = brush
    const span = Math.max(1, finish - start)
    const edge = Math.max(1, Math.round(span * 0.12))
    if (Math.abs(index - start) <= edge && index < finish) drag.current = 'start'
    else if (Math.abs(index - finish) <= edge) drag.current = 'end'
    else drag.current = 'pan'
    if (index < start || index > finish) {
      const next = panBrush(series.length, index - Math.floor(span / 2), index - Math.floor(span / 2) + span, 0)
      setBrush(next)
      origin.current = { index, brush: next }
      return
    }
    origin.current = { index, brush: [start, finish] }
  }

  function pointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return
    const index = indexAt(event)
    const delta = index - origin.current.index
    const [start, finish] = origin.current.brush
    if (drag.current === 'pan') setBrush(panBrush(series.length, start, finish, delta))
    else if (drag.current === 'start') setBrush(clampBrush(series.length, Math.min(start + delta, finish), finish))
    else setBrush(clampBrush(series.length, start, Math.max(finish + delta, start)))
  }

  const label = visible.length
    ? visible.map(point => `${formatDate(point.day)} estimated ${formatNumber(point.e1rm)} lb, average ${formatNumber(point.average)} lb`).join('. ')
    : 'No estimated one-rep max in this window'
  return <div className="rm-chart">
    <div className="segmented" role="radiogroup" aria-label="Workouts in the chart">
      <button type="button" role="radio" aria-checked={scope === 'all'} onClick={() => setScope('all')}>All workouts</button>
      <button type="button" role="radio" aria-checked={scope === 'this'} disabled={!workoutId} onClick={() => setScope('this')}>This workout</button>
    </div>
    {!series.length ? <p className="empty-target">{scope === 'this' ? 'This workout has no weighted sets for this exercise.' : 'No weighted sets for this exercise yet.'}</p> : <>
      <p className="rm-value">
        <strong>{current ? formatNumber(Math.round(current.e1rm)) : '—'}</strong>
        <span>lb</span>
        {change !== undefined && <b className={change < 0 ? 'down' : ''}>{change > 0 ? '+' : ''}{formatNumber(Number(change.toFixed(1)))}%</b>}
      </p>
      <p className="form-note">{current ? `1RM · ${formatDate(current.day)} · Avg 1RM ${formatNumber(Math.round(current.average))}` : '1RM'}</p>
      <Chart points={visible} peak={peak} label={label} />
      <svg className="rm-overview" viewBox={`0 0 ${width} 42`} role="slider" aria-label="Chart window" aria-valuemin={0}
        aria-valuemax={Math.max(0, series.length - 1)} aria-valuenow={brush[0]}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        <Overview points={series} brush={brush} />
      </svg>
      <p className="form-note">Drag the bar to move the window. Drag either edge to zoom.</p>
    </>}
    <div className="range-pills" role="group" aria-label="Chart range">
      {chartRanges.map(item => <button type="button" key={item} aria-pressed={range === item} onClick={() => setRange(item)}>{item}</button>)}
    </div>
  </div>
}

function layout(points: { e1rm: number; average: number }[]) {
  const values = points.flatMap(point => [point.e1rm, point.average])
  const low = Math.min(...values, 0)
  const high = Math.max(...values, 1)
  const span = high - low || 1
  return points.map((point, index) => {
    const x = points.length === 1 ? (left + right) / 2 : left + (right - left) * index / (points.length - 1)
    const y = (value: number) => bottom - (value - low) / span * (bottom - top)
    return { x, e: y(point.e1rm), a: y(point.average) }
  })
}

function Chart({ points, peak, label }: { points: { day: string; e1rm: number; average: number }[]; peak?: number; label: string }) {
  if (!points.length || peak === undefined) return <p className="empty-target">Nothing in this range.</p>
  const placed = layout(points)
  const peakY = layout([...points, { e1rm: peak, average: peak }]).at(-1)!.e
  const line = (key: 'e' | 'a') => placed.map(point => `${point.x},${point[key]}`).join(' ')
  const area = `${left},${bottom} ${placed.map(point => `${point.x},${point.e}`).join(' ')} ${placed.at(-1)!.x},${bottom}`
  return <svg className="rm-plot" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
    <polygon points={area} className="rm-shade" />
    <line x1={left} x2={right} y1={peakY} y2={peakY} className="rm-peak" />
    <text x={right} y={Math.max(12, peakY - 4)} textAnchor="end">Peak {formatNumber(Math.round(peak))} lb</text>
    <polyline points={line('a')} className="rm-average" fill="none" />
    <polyline points={line('e')} className="rm-estimate" fill="none" />
    {placed.map(point => <circle key={point.x} className="rm-dot" cx={point.x} cy={point.e} r="2.6" />)}
  </svg>
}

function Overview({ points, brush }: { points: { e1rm: number }[]; brush: [number, number] }) {
  if (!points.length) return null
  const low = Math.min(...points.map(point => point.e1rm))
  const high = Math.max(...points.map(point => point.e1rm))
  const span = high - low || 1
  const coords = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : 8 + (width - 16) * index / (points.length - 1)
    const y = 34 - (point.e1rm - low) / span * 26
    return [x, y] as const
  })
  const start = coords[brush[0]]?.[0] ?? 8
  const finish = coords[brush[1]]?.[0] ?? width - 8
  return <>
    <polyline points={coords.map(point => point.join(',')).join(' ')} className="rm-estimate" fill="none" />
    <rect x={Math.min(start, finish)} y="4" width={Math.max(8, Math.abs(finish - start))} height="32" className="rm-brush" />
  </>
}

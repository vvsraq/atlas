import type { ReactNode } from 'react'
import { AnimatedNumber } from './AnimatedNumber'
import { formatDate, formatNumber, type Workout } from './data'
import { MuscleDiagram, MuscleLegend } from './MuscleDiagram'
import { trainingStreak, weeklyTraining } from './progressStats'
import { countRecordsInRange } from './workoutRecords'

function Trend({ values, label }: { values: readonly number[]; label: string }) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const points = values.map((value, index) => [8 + index / (values.length - 1) * 304, high === low ? 46 : 80 - (value - low) / (high - low) * 70])
  return <svg className="trend" viewBox="0 0 320 88" role="img" aria-label={label}>
    {[10, 45, 80].map(y => <path d={`M8 ${y}H312`} key={y} stroke="var(--line)" />)}
    <polyline points={points.map(point => point.join(',')).join(' ')} fill="none" stroke="var(--accent)"
      strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    {points.map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.5" fill="var(--accent)" />)}
  </svg>
}

export function ProgressPanels({ workouts, day, weights, trackWeight, coverage }: {
  workouts: readonly Workout[]
  day: string
  weights?: Record<string, number>
  trackWeight: () => void
  coverage: ReactNode
}) {
  const { dates, volume, primary, secondary } = weeklyTraining(workouts, day)
  const total = volume.reduce((sum, amount) => sum + amount, 0)
  const count = countRecordsInRange(workouts, dates[0], dates[6])
  const streak = trainingStreak(workouts, day)
  const measurements = Object.entries(weights ?? {}).filter(([date]) => date <= day).sort().slice(-8)
  const last = measurements.at(-1)?.[1]
  return <>
    <section className="panel progress-panel" aria-label="Training volume">
      <p className="form-note">Training volume</p>
      <strong className="progress-value"><AnimatedNumber value={total} unit=" lb" /></strong>
      <Trend values={volume} label={dates.map((date, index) => `${formatDate(date)}: ${formatNumber(volume[index])} pounds`).join(', ')} />
      <div className="trend-labels" aria-hidden="true">{dates.map(date => <span key={date}>{formatDate(date).slice(0, 3)}</span>)}</div>
    </section>
    {coverage}
    <section className="panel progress-panel">
      <h2>Muscle coverage</h2>
      {primary.length > 0 ? <>
        <MuscleDiagram primary={primary} secondary={secondary} />
        <MuscleLegend primary={primary} secondary={secondary} />
      </> : <p className="form-note">Finish a workout with a library exercise to see the muscles you trained this week.</p>}
    </section>
    <section className="panel progress-panel progress-records">
      <div><strong>{count}</strong><span>PRs this week</span></div>
      <div><strong>{streak} {streak === 1 ? 'day' : 'days'}</strong><span>Workout streak</span></div>
    </section>
    <section className="panel progress-panel">
      <h2>Weight trend</h2>
      {last === undefined ? <p className="form-note">Weight entries are optional and stay in your journal.</p>
        : <p className="form-note">Latest entry · {formatNumber(last)} kg</p>}
      {measurements.length > 1 && <Trend values={measurements.map(([, value]) => value)}
        label={measurements.map(([date, value]) => `${formatDate(date)}: ${formatNumber(value)} kilograms`).join(', ')} />}
      <button className="text-button" onClick={trackWeight}>Log measurement</button>
    </section>
  </>
}

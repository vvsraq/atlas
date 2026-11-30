import assert from 'node:assert/strict'
import test from 'node:test'
import type { Workout } from '../src/data.ts'
import { sampleLatPulldown } from './fixtures/strengthHistory.mjs'
import { brushForRange, changePercent, estimated1RM, filterRange, panBrush, peakOf, seriesForExercise } from '../src/training/oneRepMax.ts'
import { weekMinutes, sleepAverage } from '../src/homeStats.ts'
import { sourceEnabled } from '../src/nutrition/foodSources.ts'

const set = (id: string, exercise: string, reps: number, weight: number) => ({ id, exercise, reps, weight })
const workout = (id: string, day: string, ...sets: ReturnType<typeof set>[]): Workout => ({ id, day, name: id, sets })

test('estimated 1RM uses the load for one rep and Epley after that', () => {
  assert.equal(estimated1RM(100, 1), 100)
  assert.equal(estimated1RM(100, 5), 100 * (1 + 5 / 30))
  assert.equal(estimated1RM(0, 5), undefined)
  assert.equal(estimated1RM(100, 0), undefined)
})

test('chart ranges, peak, moving average and the scrubber window', () => {
  const history = [
    workout('old', '2026-01-01', set('a', 'Synthetic press', 1, 220)),
    workout('mid', '2026-08-01', set('b', 'Synthetic press', 5, 100)),
    workout('now', '2026-08-20', set('c', 'Synthetic press', 1, 180)),
  ]
  const series = seriesForExercise(history, 'Synthetic press', '2026-08-20')
  assert.deepEqual(series.map(point => point.day), ['2026-01-01', '2026-08-01', '2026-08-20'])
  assert.equal(series[1].e1rm, 100 * (1 + 5 / 30))
  assert.equal(series[0].average, 220)
  assert.ok(series[2].average < series[2].e1rm || series[2].average > 0)
  const week = filterRange(series, '2026-08-20', '1W')
  assert.deepEqual(week.map(point => point.day), ['2026-08-20'])
  const quarter = filterRange(series, '2026-08-20', '3M')
  assert.equal(quarter[0].day, '2026-08-01')
  assert.equal(peakOf(series), 220)
  assert.equal(peakOf(week), 180)
  assert.ok((changePercent(series) ?? 0) < 0)
  const brush = brushForRange(series, '2026-08-20', '3M')
  assert.deepEqual(brush, [1, 2])
  assert.deepEqual(panBrush(series.length, 1, 2, -5), [0, 1])
  const onlyThis = seriesForExercise(history, 'Synthetic press', '2026-08-20', 'now')
  assert.deepEqual(onlyThis.map(point => point.e1rm), [180])
  assert.equal(filterRange(series, '2026-08-20', 'All').length, 3)
  assert.equal(filterRange(series, '2026-08-20', '1M').length, 2)
  assert.equal(filterRange(series, '2026-08-20', '6M').length, 2)
  assert.equal(filterRange(series, '2026-08-20', '1Y').length, 3)
})

test('the synthetic lat pulldown history is long enough to show a real chart', () => {
  const history = sampleLatPulldown(new Date('2026-11-30T12:00:00'))
  assert.ok(history.length >= 20 && history.length <= 30)
  const series = seriesForExercise(history, 'Lat pulldown', history.at(-1).day)
  assert.equal(series.length, history.length)
  assert.ok(series.at(-1).e1rm > series[0].e1rm)
  assert.ok(new Set(series.map(point => point.e1rm)).size > 8)
  const first = history[0].day
  const last = history.at(-1).day
  assert.ok(last > first)
  assert.ok(Number(last.slice(5, 7)) !== Number(first.slice(5, 7)) || last.slice(0, 4) !== first.slice(0, 4))
})

test('home cardio and sleep use logged numbers only, and disabled food sources stay off', () => {
  const days = {
    '2026-08-16': { cardioMinutes: 20, sleep: 7 },
    '2026-08-18': { cardioMinutes: 10, sleep: 9 },
  }
  assert.equal(weekMinutes(days, '2026-08-18', item => item.cardioMinutes).total, 30)
  assert.equal(sleepAverage(days, '2026-08-18'), 8)
  assert.equal(weekMinutes({}, '2026-08-18', item => item.cardioMinutes).logged, 0)
  assert.equal(sourceEnabled('atlas', { yours: true, atlas: false, openFoodFacts: true }), false)
  assert.equal(sourceEnabled('facts', { yours: true, atlas: false, openFoodFacts: true }), true)
})

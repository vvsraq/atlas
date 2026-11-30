/** Synthetic lat-pulldown sessions for screenshots and chart tests. Not journal data. */
export function sampleLatPulldown(end = new Date()) {
  const count = 26
  const span = 220
  return Array.from({ length: count }, (_, index) => {
    const offset = -Math.round((span * (count - 1 - index)) / (count - 1))
    const date = new Date(end)
    date.setDate(date.getDate() + offset)
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((value, place) => String(value).padStart(place ? 2 : 4, '0')).join('-')
    const wave = Math.round(12 * Math.sin(index * 0.85))
    const weight = Math.max(75, 88 + index * 2 + wave)
    const reps = [5, 5, 4, 6, 3][index % 5]
    return {
      id: 'sample-lat-' + index,
      day,
      name: 'Pull day',
      sets: [{ id: 'sample-set-' + index, exercise: 'Lat pulldown', reps, weight }],
    }
  })
}

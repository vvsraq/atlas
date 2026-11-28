import { exerciseCatalog, exerciseKey, muscleLabels } from '../exercises/catalog.ts'
import type { Muscle } from '../exercises/types.ts'
import { principles } from './principles.ts'
import { splits } from './splits.ts'

export const trainingDisclaimer = 'On-device reference for general training education. The layouts are examples. This reference does not provide medical advice, personalised programming, or calorie or macro targets.'

// Exercise Library uses canonical names as its detail identifiers.
export const catalogExercise = (name: string) => exerciseCatalog.find(exercise => exercise.name === name)
export const splitById = (id: string) => splits.find(split => split.id === id)
export const principleById = (id: string) => principles.find(principle => principle.id === id)
export const splitHref = (id: string) => '#/training/splits/' + id
export const principleHref = (id: string) => '#/training/principles/' + id

export function trainingReturnHref(from: string | null) {
  const match = from?.match(/^#\/training\/(splits|principles)\/([a-z0-9-]+)$/)
  if (!match) return undefined
  const [, section, id] = match
  if (section === 'splits' && splitById(id)) return splitHref(id)
  if (section === 'principles' && principleById(id)) return principleHref(id)
  return undefined
}

function matchesQuery(query: string, fields: readonly string[]) {
  const words = exerciseKey(query.replace(/\//g, ' ')).split(' ')
  const text = exerciseKey(fields.join(' '))
  return words.every(word => text.includes(word))
}

export function searchSplits(query: string, days: string) {
  return splits.filter(split =>
    (!days || String(split.daysPerWeek) === days) &&
    matchesQuery(query, [
      split.name, ...split.aliases, split.suits,
      ...Object.values(split.layout).flatMap(day => [day.focus, ...day.groups.map(group => muscleLabels[group]), ...day.exercises]),
    ]),
  )
}

export function searchPrinciples(query: string) {
  return principles.filter(item => matchesQuery(query, [item.name, ...item.aliases, item.summary]))
}

export function splitsUsingExercise(name: string) {
  return splits.filter(split => Object.values(split.layout).some(day => day.exercises.includes(name)))
}

export function splitsFocusingOnGroup(group: Muscle) {
  return splits.filter(split => Object.values(split.layout).some(day => day.groups.includes(group)))
}

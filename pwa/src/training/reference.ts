import { exerciseCatalog, exerciseKey, muscleLabels } from '../exercises/catalog.ts'
import type { Muscle } from '../exercises/types.ts'
import { principles } from './principles.ts'
import { splits } from './splits.ts'

export const trainingDisclaimer = 'These examples are for general training education.'

// Exercise Library uses canonical names as its detail identifiers.
const exercisesByName = new Map(exerciseCatalog.map(exercise => [exercise.name, exercise]))
export const catalogExercise = (name: string) => exercisesByName.get(name)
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


const searchKey = (text: string) => exerciseKey(text.replace(/[·/+,]/g, ' '))
const splitIndex = splits.map(split => {
  const days = Object.values(split.layout)
  const groups = new Set(days.flatMap(day => day.groups))
  const exercises = new Set(days.flatMap(day => day.exercises))
  const text = searchKey([
    split.name, ...split.aliases, split.suits, ...days.map(day => day.focus),
    ...Array.from(groups, group => muscleLabels[group]), ...exercises,
  ].join(' '))
  return { split, text, groups, exercises }
})
const principleIndex = principles.map(item => ({
  item,
  text: searchKey([item.name, ...item.aliases, item.summary].join(' ')),
}))

export function searchSplits(query: string, days: string) {
  const words = searchKey(query).split(' ')
  return splitIndex.filter(({ split, text }) =>
    (!days || String(split.daysPerWeek) === days) && words.every(word => text.includes(word)),
  ).map(({ split }) => split)
}

export function searchPrinciples(query: string) {
  const words = searchKey(query).split(' ')
  return principleIndex.filter(({ text }) => words.every(word => text.includes(word))).map(({ item }) => item)
}

export function splitsUsingExercise(name: string) {
  return splitIndex.filter(({ exercises }) => exercises.has(name)).map(({ split }) => split)
}

export function splitsFocusingOnGroup(group: Muscle) {
  return splitIndex.filter(({ groups }) => groups.has(group)).map(({ split }) => split)
}

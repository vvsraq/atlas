import type { Muscle } from '../exercises/types.ts'

type DayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7
type Focus = {
  focus: string
  groups: readonly Muscle[]
  exercises: readonly string[]
}

export type Split = {
  id: string
  name: string
  aliases: readonly string[]
  daysPerWeek: number
  suits: string
  pros: readonly string[]
  cons: readonly string[]
  layout: Partial<Record<DayNumber, Focus>>
  recovery: string
}

function focus(name: string, groups: readonly Muscle[], ...exercises: string[]): Focus {
  return { focus: name, groups, exercises }
}

const fullA = focus('Full body · squat emphasis', ['quads', 'glutes', 'chest', 'upperBack', 'hamstrings', 'core'],
  'Dumbbell squat', 'Push-up', 'Chest-supported row', 'Leg curl', 'Dead bug')
const fullB = focus('Full body · hinge emphasis', ['hamstrings', 'glutes', 'chest', 'lats', 'quads', 'core'],
  'Dumbbell Romanian deadlift', 'Dumbbell incline press', 'Lat pulldown', 'Step-up', 'Side plank')
const upperA = focus('Upper body · horizontal push and pull', ['chest', 'upperBack', 'shoulders', 'biceps', 'triceps'],
  'Dumbbell bench press', 'Seated cable row', 'Lateral raise', 'Bicep curl', 'Triceps pushdown')
const upperB = focus('Upper body · vertical push and pull', ['shoulders', 'lats', 'biceps', 'chest', 'triceps'],
  'Machine shoulder press', 'Lat pulldown', 'Hammer curl', 'Machine chest press', 'Rope pushdown')
const lowerA = focus('Lower body · squat emphasis', ['quads', 'glutes', 'hamstrings', 'calves', 'core'],
  'Squat', 'Leg curl', 'Calf raise', 'Plank')
const lowerB = focus('Lower body · hinge emphasis', ['hamstrings', 'glutes', 'quads', 'calves', 'core'],
  'Romanian deadlift', 'Step-up', 'Dumbbell calf raise', 'Dead bug')
const push = focus('Push', ['chest', 'shoulders', 'triceps'],
  'Dumbbell bench press', 'Machine shoulder press', 'Lateral raise', 'Triceps pushdown')
const pull = focus('Pull', ['lats', 'upperBack', 'shoulders', 'biceps'],
  'Lat pulldown', 'Chest-supported row', 'Rear delt fly', 'Hammer curl')
const torso = focus('Torso', ['chest', 'lats', 'upperBack', 'shoulders', 'core'],
  'Dumbbell incline press', 'Lat pulldown', 'Seated cable row', 'Lateral raise', 'Dead bug')
const limbs = focus('Limbs', ['quads', 'glutes', 'hamstrings', 'calves', 'biceps', 'triceps'],
  'Leg press', 'Leg curl', 'Calf raise', 'Cable curl', 'Rope pushdown')
const chestBack = focus('Chest and back', ['chest', 'lats', 'upperBack'],
  'Bench press', 'Cable fly', 'Lat pulldown', 'Machine row')
const shouldersArms = focus('Shoulders and arms', ['shoulders', 'biceps', 'triceps'],
  'Machine shoulder press', 'Lateral raise', 'Cable curl', 'Triceps pushdown')

export const splits: readonly Split[] = [
  {
    id: 'full-body-2', name: 'Full body · 2 days', aliases: ['twice weekly', '2-day full body'], daysPerWeek: 2,
    suits: 'People who want to cover several movement patterns in two visits.',
    pros: ['Few gym visits', 'Regular practice of both upper- and lower-body movements'],
    cons: ['Sessions can run long', 'Missing a visit removes half the training week'],
    layout: { 1: fullA, 4: fullB },
    recovery: 'The example leaves at least two days between sessions for recovery or other activities.',
  },
  {
    id: 'full-body-3', name: 'Full body · 3 days', aliases: ['three times weekly', '3-day full body'], daysPerWeek: 3,
    suits: 'People who like frequent movement practice and can space out three sessions.',
    pros: ['More chances to practice', 'Work can be spread across three visits'],
    cons: ['Many muscle groups overlap across days', 'Some groups appear as a listed focus on only one day'],
    layout: { 1: fullA, 3: fullB, 5: fullA },
    recovery: 'The example alternates training and rest days. If fatigue builds, compare how demanding the sessions are as well as their spacing.',
  },
  {
    id: 'upper-lower-4', name: 'Upper / lower', aliases: ['UL', 'upper lower split'], daysPerWeek: 4,
    suits: 'People who prefer focused sessions and have four days available.',
    pros: ['Each body region gets two sessions', 'Upper and lower exercises can have separate priorities'],
    cons: ['Lower sessions can be demanding', 'A missed session mostly affects one region'],
    layout: { 1: upperA, 2: lowerA, 4: upperB, 5: lowerB },
    recovery: 'Upper and lower days can sit next to each other. Grip and trunk fatigue may still carry over.',
  },
  {
    id: 'ppl-3', name: 'Push / pull / legs · 3 days', aliases: ['PPL', '3-day PPL'], daysPerWeek: 3,
    suits: 'People who like grouping exercises by movement and prefer three focused sessions.',
    pros: ['Simple categories', 'Several open days in the week'],
    cons: ['Most groups have one main session', 'Missing a day can leave an entire movement category out'],
    layout: { 1: push, 3: pull, 5: lowerA },
    recovery: 'The example places a rest day between sessions. Pull and leg work can both load the grip and trunk.',
  },
  {
    id: 'ppl-6', name: 'Push / pull / legs · 6 days', aliases: ['PPL', '6-day PPL'], daysPerWeek: 6,
    suits: 'People comparing high-frequency schedules who can reliably make six visits.',
    pros: ['Each movement category has two slots', 'Weekly work can be spread over more sessions'],
    cons: ['One open day', 'Repeated upper-body sessions share shoulder and elbow demands'],
    layout: { 1: push, 2: pull, 3: lowerA, 4: push, 5: pull, 6: lowerB },
    recovery: 'The two passes through PPL can differ in difficulty. Six visits do not imply six hard sessions.',
  },
  {
    id: 'ppl-upper-lower-5', name: 'PPL + upper / lower', aliases: ['PPL UL', 'push pull legs hybrid'], daysPerWeek: 5,
    suits: 'People who want both focused movement days and mixed upper- and lower-body sessions.',
    pros: ['Combines two ways to group exercises', 'Two sessions each for pushing and lower-body work'],
    cons: ['Five visits', 'The combined upper day can be busy'],
    layout: { 1: push, 2: pull, 3: lowerA, 5: upperA, 6: lowerB },
    recovery: 'Thursday separates the movement days from the mixed sessions. Back-to-back days can still share grip or trunk demands.',
  },
  {
    id: 'body-part-5', name: 'Body-part split', aliases: ['bro split', 'bodybuilding split'], daysPerWeek: 5,
    suits: 'People comparing schedules organized around one main area per session.',
    pros: ['Clear daily focus', 'Room for several angles or movements for one area'],
    cons: ['Work for a group can cluster in one session', 'A missed day can remove the main slot for that area'],
    layout: {
      1: focus('Chest', ['chest'], 'Dumbbell bench press', 'Dumbbell incline press', 'Cable fly'),
      2: focus('Back', ['lats', 'upperBack', 'traps'], 'Lat pulldown', 'Machine row', 'Shrug'),
      3: lowerA,
      5: focus('Shoulders', ['shoulders'], 'Machine shoulder press', 'Lateral raise', 'Rear delt fly'),
      6: focus('Arms', ['biceps', 'triceps'], 'Bicep curl', 'Hammer curl', 'Rope pushdown'),
    },
    recovery: 'Presses also use the triceps, and pulls use the biceps. Dedicated arm days add to that work.',
  },
  {
    id: 'arnold-6', name: 'Arnold split', aliases: ['chest back shoulders arms legs', 'antagonist split'], daysPerWeek: 6,
    suits: 'People studying a classic bodybuilding layout built around paired body areas.',
    pros: ['Two weekly slots for each focus', 'Chest and back work share a session'],
    cons: ['Six visits', 'Chest and back work overlaps with the next day’s shoulder and arm session'],
    layout: { 1: chestBack, 2: shouldersArms, 3: lowerA, 4: chestBack, 5: shouldersArms, 6: lowerB },
    recovery: 'Chest and back exercises already involve shoulders and arms. That overlap matters when comparing workloads across days.',
  },
  {
    id: 'torso-limbs-4', name: 'Torso / limbs', aliases: ['trunk and limbs', 'torso limbs split'], daysPerWeek: 4,
    suits: 'People who prefer to put direct arm work alongside leg work.',
    pros: ['Direct arm work has a dedicated slot', 'Two weekly slots for each focus'],
    cons: ['Limb sessions cover several groups', 'Arm fatigue can overlap with torso sessions'],
    layout: { 1: torso, 2: limbs, 4: torso, 6: limbs },
    recovery: 'Monday and Tuesday share elbow demands through pulling and curling. The other pair has a rest day in between.',
  },
  {
    id: 'main-lift-4', name: 'Four-day main-lift template', aliases: ['5/3/1 style', 'four main lifts'], daysPerWeek: 4,
    suits: 'People exploring how a main lift can organize each session.',
    pros: ['Each day has one clear priority', 'Accessory movements can balance the main lift'],
    cons: ['The example assumes barbell access', 'A main lift appears only once as the first exercise'],
    layout: {
      1: focus('Squat lead', ['quads', 'glutes', 'hamstrings', 'core'], 'Squat', 'Leg curl', 'Dead bug'),
      2: focus('Bench press lead', ['chest', 'upperBack', 'triceps'], 'Bench press', 'Seated cable row', 'Triceps pushdown'),
      4: focus('Deadlift lead', ['glutes', 'hamstrings', 'quads', 'core'], 'Deadlift', 'Step-up', 'Side plank'),
      5: focus('Overhead press lead', ['shoulders', 'lats', 'biceps'], 'Overhead press', 'Lat pulldown', 'Hammer curl'),
    },
    recovery: 'Squat and deadlift days have a gap between them. Changes in main-lift effort across weeks affect fatigue as much as the layout does.',
  },
  {
    id: 'minimalist-2', name: 'Minimalist · 2 days', aliases: ['short sessions', 'basic dumbbell split'], daysPerWeek: 2,
    suits: 'People looking for examples with few exercises and little equipment.',
    pros: ['Three examples per session', 'Uses dumbbells and bodyweight'],
    cons: ['Some groups receive only indirect work', 'Fewer variations to practice'],
    layout: {
      2: focus('Squat, push and pull', ['quads', 'glutes', 'chest', 'lats'], 'Dumbbell squat', 'Push-up', 'Elbows-tucked row'),
      5: focus('Hinge, push and pull', ['hamstrings', 'glutes', 'chest', 'upperBack'], 'Dumbbell Romanian deadlift', 'Dumbbell floor press', 'Elbows-out row'),
    },
    recovery: 'Both days use the shoulders and elbows. The example spaces the sessions across the week.',
  },
  {
    id: 'upper-lower-full-3', name: 'Upper / lower / full body', aliases: ['ULF', 'three-day hybrid'], daysPerWeek: 3,
    suits: 'People who like a mix of focused and full-body sessions.',
    pros: ['Each broad region gets two slots', 'Three visits cover several movement patterns'],
    cons: ['The full-body day combines demands', 'Missing the mixed day reduces practice for both regions'],
    layout: { 1: upperA, 3: lowerA, 5: fullB },
    recovery: 'A rest day separates the lower-focused day and the full-body day. Both involve the hips and knees.',
  },
]

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

export function weeklyFrequency(split: Split) {
  const frequency = new Map<Muscle, number>()
  for (const day of Object.values(split.layout)) {
    for (const group of day.groups) frequency.set(group, (frequency.get(group) ?? 0) + 1)
  }
  return frequency
}

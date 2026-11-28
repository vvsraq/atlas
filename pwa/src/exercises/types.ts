import type { JointAction } from '../jointActions.ts'

export const muscleLabels = {
  chest: 'Chest',
  lats: 'Lats',
  upperBack: 'Upper back',
  lowerBack: 'Lower back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  tibialis: 'Tibialis',
  core: 'Core',
  adductors: 'Adductors',
  abductors: 'Abductors',
  traps: 'Traps',
} as const

export type Muscle = keyof typeof muscleLabels

export const equipmentLabels = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  band: 'Band',
} as const

export type Equipment = keyof typeof equipmentLabels

export const categoryNotes: Record<Equipment, string> = {
  barbell: 'Barbell cues follow common coaching points in NSCA strength-training references: brace the torso, move the bar on a controlled path, and use the joint actions the lift is known for.',
  dumbbell: 'Dumbbell cues follow resistance-training descriptions used in NSCA and ACSM references, with a matched path on each side.',
  cable: 'Cable cues follow common coaching for a steady line of pull and a controlled return, as described in standard strength-training references.',
  machine: 'Machine cues follow selectorized-equipment setup in NSCA resistance-training references, including lining the working joint up with the machine pivot when it has one.',
  bodyweight: 'Bodyweight cues follow common calisthenic coaching: keep the torso rigid when the exercise asks for it, and use a range you can control.',
  kettlebell: 'Kettlebell cues follow common strength-coaching descriptions: pack the shoulder on presses and carries, and hinge at the hip on swings.',
  band: 'Band cues follow common resistance-band coaching: keep tension on the band and move through the joint action the exercise is named for.',
}

export const libraryDisclaimer = 'On-device technique reference for logging. It is not medical advice and does not set training, calorie, or macro targets.'

export type Exercise = {
  name: string
  aliases: readonly string[]
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  actions: readonly JointAction[]
  equipment: Equipment
  cues: readonly string[]
  mistakes: readonly string[]
}

export const exerciseKey = (name: string) => name.trim().toLowerCase().replace(/[-\s]+/g, ' ')

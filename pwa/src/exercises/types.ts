export const jointActionLabels = {
  elbowFlexion: 'Elbow flexion',
  elbowExtension: 'Elbow extension',
  hipExtension: 'Hip extension',
  hipFlexion: 'Hip flexion',
  hipAbduction: 'Hip abduction',
  hipAdduction: 'Hip adduction',
  hipExternalRotation: 'Hip external rotation',
  kneeExtension: 'Knee extension',
  kneeFlexion: 'Knee flexion',
  anklePlantarflexion: 'Ankle plantarflexion',
  ankleDorsiflexion: 'Ankle dorsiflexion',
  shoulderAdduction: 'Shoulder adduction',
  shoulderExtension: 'Shoulder extension',
  shoulderFlexion: 'Shoulder flexion',
  shoulderAbduction: 'Shoulder abduction',
  shoulderHorizontalAdduction: 'Shoulder horizontal adduction',
  shoulderHorizontalAbduction: 'Shoulder horizontal abduction',
  shoulderExternalRotation: 'Shoulder external rotation',
  scapularRetraction: 'Scapular retraction',
  scapularProtraction: 'Scapular protraction',
  scapularElevation: 'Scapular elevation',
  scapularDepression: 'Scapular depression',
  wristFlexion: 'Wrist flexion',
  wristExtension: 'Wrist extension',
  trunkFlexion: 'Trunk flexion',
  trunkRotation: 'Trunk rotation',
  trunkLateralFlexion: 'Trunk lateral flexion',
  trunkAntiExtension: 'Trunk anti-extension hold',
  trunkAntiRotation: 'Trunk anti-rotation hold',
  trunkAntiLateralFlexion: 'Trunk anti-lateral-flexion hold',
} as const

export type JointAction = keyof typeof jointActionLabels

export const muscles = [
  'Chest', 'Front deltoids', 'Side deltoids', 'Rear deltoids', 'Triceps', 'Biceps', 'Forearms', 'Finger flexors',
  'Lats', 'Upper back', 'Traps', 'Rotator cuff', 'Serratus anterior', 'Glutes', 'Quadriceps',
  'Hamstrings', 'Adductors', 'Hip abductors', 'Hip flexors', 'Calves', 'Tibialis posterior', 'Shins', 'Toe extensors',
  'Abdominals', 'Obliques', 'Spinal erectors',
] as const

export const equipment = [
  'Bodyweight', 'Barbell', 'Dumbbell', 'Kettlebell', 'Cable', 'Machine', 'Resistance band',
  'Pull-up bar', 'Bench', 'Suspension trainer', 'Medicine ball', 'Stability ball', 'Ab wheel', 'Weight plate', 'Landmine attachment', 'Fixed bar',
] as const

export const categorySources = {
  Push: 'NSCA, Exercise Technique Manual for Resistance Training, upper-body pressing. Neumann, Kinesiology of the Musculoskeletal System, shoulder and elbow mechanics.',
  Pull: 'NSCA, Exercise Technique Manual for Resistance Training, upper-body pulling. Neumann, Kinesiology of the Musculoskeletal System, shoulder and scapular mechanics.',
  Arms: 'ACE Exercise Library, arm exercise instruction. Neumann, Kinesiology of the Musculoskeletal System, elbow and wrist mechanics.',
  'Lower body': 'NSCA, Exercise Technique Manual for Resistance Training, lower-body lifts. Neumann, Kinesiology of the Musculoskeletal System, hip, knee, and ankle mechanics.',
  Core: 'ACE Exercise Library, abdominal and trunk exercises. McGill, Low Back Disorders, trunk stability and load control.',
} as const

export type Muscle = typeof muscles[number]
export type Equipment = typeof equipment[number]
export type ExerciseCategory = keyof typeof categorySources

export type Exercise = {
  name: string
  aliases: readonly string[]
  category: ExerciseCategory
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  actions: readonly JointAction[]
  equipment: readonly Equipment[]
  howTo: string
  mistakes: readonly string[]
}

type Mechanics = Pick<Exercise, 'primary' | 'secondary' | 'actions'>
type Entry = readonly [
  name: string,
  equipment: Equipment | readonly Equipment[],
  howTo: string,
  mistake: string,
  aliases?: readonly string[],
]

export function exerciseFamily(category: ExerciseCategory, mechanics: Mechanics, entries: readonly Entry[]): Exercise[] {
  return entries.map(([name, gear, howTo, mistake, aliases = []]) => ({
    ...mechanics,
    name,
    aliases,
    category,
    equipment: typeof gear === 'string' ? [gear] : gear,
    howTo,
    mistakes: [mistake],
  }))
}

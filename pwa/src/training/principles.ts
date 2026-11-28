import type { Muscle } from '../exercises/types.ts'
import type { JointAction } from '../jointActions.ts'

export type Principle = {
  id: string
  name: string
  aliases: readonly string[]
  summary: string
  points: readonly string[]
  apply: string
  mistakes: readonly string[]
  related: {
    principles: readonly string[]
    splits?: readonly string[]
    exercises?: readonly string[]
    groups?: readonly Muscle[]
    actions?: readonly JointAction[]
  }
  sourceNote?: string
}

export const effortScale = [
  { rpe: '10', rir: '0', meaning: 'No more complete reps' },
  { rpe: '9', rir: '1', meaning: 'About one rep left' },
  { rpe: '8', rir: '2', meaning: 'About two reps left' },
  { rpe: '7', rir: '3', meaning: 'About three reps left' },
  { rpe: '5–6', rir: '4–6', meaning: 'Several reps left, harder to estimate' },
  { rpe: '1–4', rir: 'Varies', meaning: 'Light to very light effort' },
] as const

export const principles: readonly Principle[] = [
  {
    id: 'progressive-overload', name: 'Progressive overload', aliases: ['progression', 'adding weight'],
    summary: 'As a movement gets easier, a gradual increase in challenge gives the body a new reason to adapt.',
    points: ['Load, repetitions and sets can all change the challenge.', 'A steadier or fuller rep at the same load can show progress in skill.'],
    apply: 'Compare the same exercise across sessions with similar form, range and rest. Look for a trend over several sessions.',
    mistakes: ['Adding load when technique is slipping.', 'Expecting progress every session.'],
    related: { principles: ['volume', 'technique', 'consistency'], splits: ['full-body-2'], exercises: ['Dumbbell squat'] },
  },
  {
    id: 'volume', name: 'Volume', aliases: ['weekly sets', 'sets per muscle', 'training dose', 'hypertrophy'],
    summary: 'Volume is the amount of work done. One common measure is working sets per muscle group per week.',
    points: [
      'Adult muscle-growth research has compared fewer than 5, 5–9, and 10 or more weekly sets per muscle. Growth can occur at lower volumes. Higher volumes were associated with more growth on average, though the comparison across those three ranges was inconclusive.',
      'How a study counts multi-joint exercises matters. A press works the chest and also involves the triceps. Warm-up sets are usually counted separately.',
    ],
    apply: 'In a sample week, two sets of leg curls on each of two days add up to four direct hamstring sets. Keep indirect hamstring work visible when comparing layouts.',
    mistakes: ['Treating adult research ranges as quotas.', 'Counting every secondary muscle as receiving the same work as the primary muscle.'],
    related: { principles: ['frequency', 'recovery'], groups: ['hamstrings'], exercises: ['Leg curl'], splits: ['upper-lower-4'] },
    sourceNote: 'Research context: Schoenfeld et al. (2017), PMID 27433992. A trial in trained adults also compared three set volumes (Schoenfeld et al., 2019, PMID 30153194).',
  },
  {
    id: 'intensity', name: 'Intensity', aliases: ['load', '1RM', 'RPE', 'RIR', 'effort'],
    summary: 'Intensity can describe the weight relative to a one-rep maximum or how hard a set feels.',
    points: ['A one-rep maximum (1RM) is the most weight someone can lift for one complete rep of a specific exercise. Percentages can be explained with a hypothetical maximum.', 'RPE is rating of perceived exertion. In the simplified lifting scale below, it is anchored to reps in reserve (RIR), an estimate of how many complete reps were left.'],
    apply: 'If a hypothetical 1RM is 40 kg, 75% is 30 kg. Someone using that load might finish a set at RPE 8 if they estimate two reps left. The percentage and effort describe different things.',
    mistakes: ['Assuming a load percentage always produces the same number of reps.', 'Treating an RIR estimate as an exact measurement.'],
    related: { principles: ['proximity-to-failure', 'rep-ranges'], splits: ['main-lift-4'], exercises: ['Machine chest press'] },
    sourceNote: 'Effort scale adapted from Zourdos et al. (2016), PMID 26049792.',
  },
  {
    id: 'proximity-to-failure', name: 'Proximity to failure', aliases: ['failure', 'reps in reserve'],
    summary: 'Proximity to failure describes how close a set comes to the point where another full repetition would be impossible.',
    points: ['Technique may break down before the muscles can no longer move the load.', 'Strength and muscle growth can improve with reps left in reserve. Very hard sets can add fatigue.'],
    apply: 'When watching a set, distinguish slowing down from losing a controlled range or position. Both can inform how hard the set was.',
    mistakes: ['Forcing a rep after form breaks down.', 'Using failure as the only way to judge whether a set counted.'],
    related: { principles: ['intensity', 'technique', 'rest-intervals'], exercises: ['Leg extension'] },
  },
  {
    id: 'rep-ranges', name: 'Rep ranges', aliases: ['repetitions', 'strength', 'hypertrophy', 'endurance'],
    summary: 'Low, middle and high rep ranges have overlapping effects on strength, muscle growth and endurance.',
    points: ['As examples, 1–5 reps with heavier loads emphasize practice for maximal strength. Middle ranges such as 6–15 are common in muscle-growth training, which can work across a wider range.', 'Higher ranges such as 15 or more reps with lighter loads often emphasize local muscular endurance. The boundaries are approximate.'],
    apply: 'When comparing sets, check the exercise, load and effort alongside the rep count.',
    mistakes: ['Treating one rep range as the only way to build strength or muscle.', 'Ignoring how much practice the exercise requires.'],
    related: { principles: ['intensity', 'proximity-to-failure', 'rest-intervals'], exercises: ['Leg press'] },
    sourceNote: 'Morton et al. (2016) compared lighter and heavier loads in trained adult men who continued each set until they could no longer complete a rep. PMID 27174923.',
  },
  {
    id: 'rest-intervals', name: 'Rest intervals', aliases: ['breaks between sets', 'rest time'],
    summary: 'Rest between sets gives breathing, grip and working muscles time to recover.',
    points: ['Demanding multi-joint exercises often need longer breaks than simpler exercises.', 'In one adult study, three minutes of rest supported greater strength gains than one minute under the conditions tested.'],
    apply: 'Compare rep quality across sets. If the next set starts while breathing or grip still limits the movement, rest may explain the drop in performance.',
    mistakes: ['Rushing the next set to make it feel harder.', 'Using the same timer for every movement.'],
    related: { principles: ['intensity', 'recovery'], exercises: ['Leg press', 'Bicep curl'] },
    sourceNote: 'Research example: Schoenfeld et al. (2016), PMID 26605807.',
  },
  {
    id: 'frequency', name: 'Frequency', aliases: ['days per week', 'training days'],
    summary: 'Frequency is how often a muscle group, exercise or movement is trained in a given period.',
    points: ['A four-day split may train each body region twice.', 'Spreading the same weekly work across more sessions can make each session shorter and create more chances to practice.'],
    apply: 'Compare the weekly frequency tables for three-day PPL and upper/lower. Check both the number of visits and the number of times each muscle group is a focus.',
    mistakes: ['Confusing gym visits with frequency for one muscle.', 'Assuming extra sessions automatically improve results.'],
    related: { principles: ['volume', 'consistency', 'recovery'], splits: ['ppl-3', 'upper-lower-4'] },
  },
  {
    id: 'deloads', name: 'Deloads', aliases: ['lighter week', 'reduced training'],
    summary: 'A deload is a temporary period of easier training intended to reduce accumulated fatigue.',
    points: ['A lighter period can involve fewer sets, less load, more reps in reserve or fewer sessions.', 'Timing can be planned ahead or adjusted based on how training and other demands are going.'],
    apply: 'When comparing two training weeks, look for fewer demanding sets or lower effort on familiar movements during the lighter week.',
    mistakes: ['Making the lighter week harder by adding lots of new exercises.', 'Assuming everyone needs a deload on the same schedule.'],
    related: { principles: ['periodization', 'recovery', 'volume'], splits: ['main-lift-4'] },
  },
  {
    id: 'periodization', name: 'Periodization basics', aliases: ['linear', 'undulating', 'block', 'planning'],
    summary: 'Periodization organizes changes in training over time so different qualities can get attention.',
    points: ['Linear models typically shift gradually from more reps and lighter loads toward fewer reps and heavier loads.', 'Undulating models vary emphasis within a week or across nearby weeks.', 'Block models group several weeks around one main emphasis before shifting to another.'],
    apply: 'Read a sample plan across several weeks. Check whether its emphasis shifts gradually, alternates frequently or stays similar within distinct blocks.',
    mistakes: ['Confusing random exercise swaps with planned changes.', 'Assuming a weekly split tells you how training changes across months.'],
    related: { principles: ['deloads', 'progressive-overload', 'intensity'], splits: ['main-lift-4'] },
  },
  {
    id: 'exercise-selection', name: 'Exercise selection and order', aliases: ['exercise order', 'compound', 'isolation'],
    summary: 'Exercise selection decides what gets practiced. Order decides what gets attention when energy and focus are freshest.',
    points: ['Multi-joint exercises can cover several muscles. Single-joint exercises can focus work more narrowly.', 'Skills and priority movements are often placed earlier. Order can change with the purpose of the session.'],
    apply: 'Compare a row and a curl. Both involve elbow flexion, while the row also moves the shoulder and shoulder blade.',
    mistakes: ['Assuming two exercises sharing a muscle are identical.', 'Putting a priority movement last by habit.'],
    related: { principles: ['technique', 'volume'], actions: ['elbowFlexion', 'scapularRetraction'], exercises: ['Seated cable row', 'Bicep curl'], splits: ['torso-limbs-4'] },
  },
  {
    id: 'tempo', name: 'Tempo and time under tension', aliases: ['TUT', 'eccentric', 'concentric'],
    summary: 'Tempo is the timing of each part of a rep. Time under tension describes how long the muscles work during a set.',
    points: ['Tempo can describe the lowering phase, a pause, the lifting phase and a pause before the next rep.', 'Changing speed can change the load or number of reps that someone can manage.'],
    apply: 'Compare a smooth push-up with a push-up that pauses near the bottom. The pause changes the timing even if the number of reps is the same.',
    mistakes: ['Rushing through a position that needs control.', 'Assuming slower reps always produce better results.'],
    related: { principles: ['technique', 'intensity'], exercises: ['Push-up'] },
  },
  {
    id: 'warm-ups', name: 'Warm-ups', aliases: ['warmup', 'ramp-up sets', 'preparation'],
    summary: 'A warm-up prepares the body and gives you a chance to rehearse the movement before more demanding sets.',
    points: ['General movement can raise body temperature. Easier versions of the exercise let someone check setup and control.', 'The amount of preparation can vary with the exercise and the demands of the session.'],
    apply: 'For a squat example, compare an easy practice rep and a working rep. The practice rep is a chance to check stance and balance.',
    mistakes: ['Turning the warm-up into a tiring workout.', 'Skipping rehearsal for a movement that is new or technically demanding.'],
    related: { principles: ['technique', 'exercise-selection'], exercises: ['Dumbbell squat'], actions: ['kneeExtension', 'hipExtension'] },
  },
  {
    id: 'technique', name: 'Technique and range of motion', aliases: ['form', 'ROM', 'range of motion'],
    summary: 'Technique describes how an exercise is performed. Range of motion describes how far the joints move.',
    points: ['A repeatable, controlled range makes reps easier to compare.', 'Comfortable ranges vary with body proportions, the exercise and equipment setup.'],
    apply: 'In a step-up, notice how box height changes hip and knee motion. A height that allows balance and control is easier to repeat.',
    mistakes: ['Using momentum to get through a range that is hard to control.', 'Forcing motion through sharp pain.'],
    related: { principles: ['tempo', 'warm-ups', 'progressive-overload'], exercises: ['Step-up'], actions: ['hipFlexion', 'kneeExtension'], groups: ['quads'] },
  },
  {
    id: 'recovery', name: 'Recovery and sleep', aliases: ['rest days', 'sleep', 'fatigue'],
    summary: 'Recovery is the time and resources the body needs to be ready for another demand. Sleep supports attention and physical recovery.',
    points: ['Sleep, school, sports and other demands can affect how a session feels.', 'Soreness varies and can be especially noticeable after unfamiliar exercise. It is an incomplete measure of progress.'],
    apply: 'When comparing sessions, consider whether sleep or a demanding day changed how the same movements felt. A regular sleep schedule can support recovery.',
    mistakes: ['Treating soreness as a score for a good workout.', 'Ignoring how other activities add to fatigue.'],
    related: { principles: ['deloads', 'frequency', 'rest-intervals'], splits: ['full-body-3', 'ppl-6'] },
  },
  {
    id: 'consistency', name: 'Consistency and adherence', aliases: ['habits', 'schedule', 'routine'],
    summary: 'Adherence means how reliably a routine fits into real life over time.',
    points: ['A schedule can flex around school, travel, sports or other commitments.', 'Repeating familiar movements helps make progress easier to recognize.'],
    apply: 'Compare how many visits each split needs and what a missed visit would leave out. A layout with fewer sessions may be easier to repeat during busy weeks.',
    mistakes: ['Trying to cram in every missed session.', 'Changing the entire routine after one busy week.'],
    related: { principles: ['frequency', 'progressive-overload'], splits: ['minimalist-2', 'upper-lower-full-3'] },
  },
]

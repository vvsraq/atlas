import { useEffect, useRef, useState } from 'react'
import { muscleLabels, type Muscle } from './exercises/types'

type Region = readonly [muscle: Muscle, outline: string]
const half = 'M60 27 C54 26 50 23 49 16 C48 9 52 4 60 4 L60 168 H55 L44 169 Q39 169 42 164 L48 157 L47 145 Q40 129 44 111 L39 94 Q36 82 39 72 L45 49 Q41 55 38 64 Q35 73 28 84 L25 93 Q24 96 21 95 L19 100 Q16 102 14 99 L10 97 L11 91 L17 82 Q22 69 26 60 L29 49 Q31 37 41 35 L50 32 Q53 29 53 25 Z'
const front: readonly Region[] = [
  ['shoulders', 'M42 37 Q33 37 30 47 L31 54 L40 52 L47 40Z'],
  ['chest', 'M47 40 Q52 39 58 42 L59 55 Q53 58 43 52Z'],
  ['biceps', 'M38 55 L31 56 Q28 63 27 69 L33 71 Q39 65 38 55Z'],
  ['forearms', 'M26 70 L32 73 L24 87 L18 85Z'],
  ['core', 'M45 55 Q54 60 59 57 L59 79 L52 83 L45 74Z'],
  ['abductors', 'M43 75 L49 82 L47 101 L41 96 Q38 85 43 75Z'],
  ['adductors', 'M54 82 L59 88 L52 111 L48 103Z'],
  ['quads', 'M50 83 L53 87 L48 107 L52 113 L48 119 Q41 111 42 100Z'],
  ['tibialis', 'M46 119 L52 121 L52 146 L48 155 L46 140Z'],
  ['calves', 'M53 122 Q58 133 53 152 L52 154 L53 142Z'],
]
const back: readonly Region[] = [
  ['traps', 'M53 30 L59 32 L59 58 L51 50 L47 38Z'],
  ['shoulders', 'M48 39 Q38 34 33 41 L30 51 L38 54 L43 48Z'],
  ['upperBack', 'M44 48 L48 44 L56 55 L58 61 L50 59 L44 55Z'],
  ['lats', 'M43 53 L50 62 L57 64 L55 75 L48 70Z'],
  ['lowerBack', 'M57 62 L59 62 L59 81 L52 77Z'],
  ['triceps', 'M31 54 L40 54 Q37 65 33 71 L28 68Z'],
  ['forearms', 'M27 71 L32 73 L24 87 L18 85Z'],
  ['glutes', 'M49 75 L59 81 L59 89 Q54 97 44 92 L42 87Z'],
  ['abductors', 'M42 77 L48 76 L42 87 L43 98 L40 93Z'],
  ['hamstrings', 'M43 96 Q50 98 55 93 L53 106 L49 117 L45 114Z'],
  ['adductors', 'M54 102 L55 96 L58 94 L55 109Z'],
  ['calves', 'M46 120 Q51 118 54 124 L54 139 L50 151 L46 141Z'],
]

export function MuscleDiagram({ primary, secondary = [], compact = false, frontDelts = false }: {
  primary: readonly Muscle[]
  secondary?: readonly Muscle[]
  compact?: boolean
  frontDelts?: boolean
}) {
  return <div className={compact ? 'muscle-diagram compact' : 'muscle-diagram'}>
    {([['Front', front], ['Back', back]] as const).map(([label, regions]) => (
      <div key={label}>
        <svg viewBox="8 1 104 171" aria-hidden="true" focusable="false">
          {[false, true].map(mirror => <g key={String(mirror)} transform={mirror ? 'translate(120 0) scale(-1 1)' : undefined}>
            <path d={half} className="diagram-body" />
            {regions.map(([muscle, outline]) => {
              const selected = !(frontDelts && label === 'Back' && muscle === 'shoulders')
              const emphasis = selected && primary.includes(muscle) ? 'primary' : selected && secondary.includes(muscle) ? 'secondary' : undefined
              return <path key={muscle} d={outline} className="diagram-region" data-emphasis={emphasis} />
            })}
          </g>)}
        </svg>
        {!compact && <small>{label}</small>}
      </div>
    ))}
  </div>
}

export function LibraryThumbnail({ primary, secondary, frontDelts }: {
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  frontDelts?: boolean
}) {
  const target = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (visible || !target.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setVisible(true)
    }, { rootMargin: '220px' })
    observer.observe(target.current)
    return () => observer.disconnect()
  }, [visible])
  return <div className="library-thumb" ref={target} aria-hidden="true">
    {visible && <MuscleDiagram compact primary={primary} secondary={secondary} frontDelts={frontDelts} />}
  </div>
}

export function MuscleLegend({ primary, secondary, frontDelts }: {
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  frontDelts?: boolean
}) {
  return <dl className="muscle-legend">
    <div><dt>Primary</dt><dd>{primary.map(item => muscleLabels[item]).join(', ') || 'None'}</dd></div>
    <div><dt>Secondary</dt><dd>{secondary.map(item => frontDelts && item === 'shoulders' ? 'Front delts' : muscleLabels[item]).join(', ') || 'None'}</dd></div>
  </dl>
}

import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { formatNumber } from './data'

export function AnimatedNumber({ value, unit = '' }: { value: number; unit?: string }) {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const current = useRef(value)
  useEffect(() => {
    if (reduced || value === current.current) return
    const animation = animate(current.current, value, {
      type: 'spring', duration: .28, bounce: 0,
      onUpdate(next) {
        current.current = next
        setDisplay(next)
      },
    })
    return () => animation.stop()
  }, [reduced, value])
  return <><span className="visually-hidden">{formatNumber(value)}{unit}</span>
    <span aria-hidden="true">{formatNumber(reduced ? value : display)}{unit}</span></>
}

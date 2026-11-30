import { useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Icon } from './scene'

export function SwipeDelete({ children, label, remove }: { children: ReactNode; label: string; remove: () => void }) {
  const [open, setOpen] = useState(false)
  const suppressClick = useRef(false)
  const reduce = useReducedMotion()

  return <div className="swipe-row">
    {open && <button type="button" className="swipe-delete" aria-label={'Delete ' + label}
      onClick={() => { setOpen(false); remove() }}><Icon name="trash" size={17} />Delete</button>}
    <motion.div className="swipe-content" drag="x" dragConstraints={{ left: -81, right: 0 }} dragElastic={0}
      dragMomentum={false} animate={{ x: open ? -81 : 0 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 330, damping: 34 }}
      onDragStart={() => { suppressClick.current = true }}
      onDragEnd={(_, info) => {
        if (info.offset.x < -28) setOpen(true)
        else if (info.offset.x > 22) setOpen(false)
        window.setTimeout(() => { suppressClick.current = false }, 0)
      }}
      onClickCapture={event => {
        if (suppressClick.current || open) {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
        }
      }}>
      {children}
    </motion.div>
  </div>
}

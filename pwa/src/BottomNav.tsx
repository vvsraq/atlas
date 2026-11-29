import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Icon, type Glyph } from './scene'
import { nextTabIndex, slidePosition, tabIndexAt, type tabs as tabList } from './navigation'

type Props = {tabs: typeof tabList; active: string; go: (route: string) => void; target: string}
type Drag = {position: number; index: number}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const releaseSlack = 72
// A pointer release already selected its tab; the click that follows it must not select twice.
const clickAfterPointerMs = 600

// Floating pill. Tap, press-and-slide, or use the keyboard: all three select the same tab.
export function BottomNav({tabs, active, go, target}: Props) {
  const list = useRef<HTMLDivElement>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const [drag, setDrag] = useState<Drag | null>(null)
  const lastRelease = useRef(-Infinity)
  const selected = tabs.findIndex(item => item.route === active)

  const measure = (event: PointerEvent): Drag => {
    const box = list.current!.getBoundingClientRect()
    return {
      position: slidePosition(event.clientX, box.left, box.width, tabs.length),
      index: tabIndexAt(event.clientX, box.left, box.width, tabs.length),
    }
  }
  const down = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag(measure(event))
  }
  const move = (event: PointerEvent) => { if (drag) setDrag(measure(event)) }
  const up = (event: PointerEvent) => {
    if (!drag) return
    const box = list.current!.getBoundingClientRect()
    const outside = event.clientY < box.top - releaseSlack || event.clientY > box.bottom + releaseSlack
    const index = measure(event).index
    setDrag(null)
    lastRelease.current = performance.now()
    if (!outside) go(tabs[index].route)
  }
  const key = (event: KeyboardEvent) => {
    const from = Math.max(0, buttons.current.findIndex(button => button === document.activeElement))
    const next = nextTabIndex(event.key, from, tabs.length)
    if (next === undefined) return
    event.preventDefault()
    buttons.current[next]?.focus()
  }

  // Reduce Motion: the highlight jumps from tab to tab instead of following the finger.
  const shown = drag ? (reducedMotion() ? drag.index : drag.position) : Math.max(0, selected)
  const hovered = drag ? drag.index : selected
  return <nav className="bottom" aria-label="Main navigation">
    <div
      ref={list}
      className="tabbar"
      role="tablist"
      aria-label="Main sections"
      data-dragging={drag ? 'true' : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setDrag(null)}
      onLostPointerCapture={() => setDrag(null)}
      onKeyDown={key}
    >
      <span
        className="tab-highlight"
        aria-hidden="true"
        data-index={hovered}
        data-hidden={selected < 0 && !drag ? 'true' : undefined}
        style={{'--count': tabs.length, '--i': shown} as React.CSSProperties}
      />
      {tabs.map((item, index) => <button
        key={item.route}
        ref={element => { buttons.current[index] = element }}
        type="button"
        role="tab"
        aria-selected={index === selected}
        aria-controls={target}
        tabIndex={index === selected || (selected < 0 && index === 0) ? 0 : -1}
        data-hover={drag && index === hovered ? 'true' : undefined}
        onClick={() => { if (performance.now() - lastRelease.current > clickAfterPointerMs) go(item.route) }}
      >
        <Icon name={item.icon as Glyph} size={20}/>
        <span>{item.label}</span>
      </button>)}
    </div>
  </nav>
}

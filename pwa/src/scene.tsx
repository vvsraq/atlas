import {
  IconActivity, IconApple, IconBarbell, IconBell, IconCalendar, IconCamera, IconChartBarPopular,
  IconCheck, IconChevronLeft, IconChevronRight, IconCircle, IconCircleCheck, IconCircleDashed,
  IconDeviceWatch, IconDroplet, IconFlame, IconHome, IconInfoCircle, IconMessageCircle,
  IconMicrophone, IconMoon, IconPencil, IconPlayerPlayFilled, IconPlus, IconSend2, IconSettings,
  IconSearch, IconShieldCheck, IconShoe, IconSparkles, IconTargetArrow, IconToolsKitchen2, IconTrendingUp,
  IconUserFilled, IconWalk, IconBed, IconBowlSpoon, IconAdjustmentsHorizontal, IconBarbellOff,
  IconHeart, IconShare2, IconUsers, IconHomeFilled, IconBowlFilled, IconSparklesFilled, IconX, IconTrash, IconWeight,
} from '@tabler/icons-react'
import { useId, type CSSProperties, type ReactNode } from 'react'
import { dateKey, dayDate, daysOfWeek, formatNumber, percent, type Goals, type Totals } from './data'

const icons = {
  search:IconSearch, home:IconHome, homeFilled:IconHomeFilled, workouts:IconBarbell, nutrition:IconBowlSpoon,
  nutritionFilled:IconBowlFilled, progress:IconChartBarPopular, alfred:IconSparkles,
  alfredFilled:IconSparklesFilled, profile:IconUserFilled, bell:IconBell, settings:IconSettings,
  right:IconChevronRight, left:IconChevronLeft, play:IconPlayerPlayFilled,
  calories:IconFlame, carbs:IconBowlSpoon, fat:IconDroplet, sleep:IconBed, water:IconDroplet,
  circle:IconCircle, checkCircle:IconCircleCheck, dashed:IconCircleDashed, walk:IconWalk,
  goal:IconTargetArrow, food:IconToolsKitchen2, info:IconInfoCircle, calendar:IconCalendar,
  camera:IconCamera, edit:IconPencil, shoe:IconShoe, trend:IconTrendingUp, sliders:IconAdjustmentsHorizontal,
  apple:IconApple, watch:IconDeviceWatch, shield:IconShieldCheck, moon:IconMoon, chat:IconMessageCircle,
  mic:IconMicrophone, send:IconSend2, plus:IconPlus, x:IconX, trash:IconTrash,
  heart:IconHeart, share:IconShare2, friends:IconUsers,
  check:IconCheck, activity:IconActivity, rest:IconBarbellOff, weight:IconWeight,
}
export type Glyph = keyof typeof icons | 'protein' | 'steps'
export function Icon({name, size=20}: {name:Glyph;size?:number}) {
  const drawn = {
    nutrition: <><path d="M2.6 10.2h18.8c-.5 7-3.6 10.2-9.4 10.2S3.1 17.2 2.6 10.2Z"/><path d="M12 10c0-3 1.8-5 4.8-5.2M10 8.2c-.4-2-1.7-3-3.7-3.3M16.2 8c1.5-.1 2.8-.8 3.6-2.1"/></>,
    nutritionFilled: <><path d="M2.3 10h19.4c-.5 7.4-3.7 10.7-9.7 10.7S2.8 17.4 2.3 10Z" fill="currentColor" stroke="none"/><path d="M12 8.2c.4-2.2 1.9-3.7 4.4-4M9.1 7.2c-.4-1.3-1.4-2.2-2.8-2.6M16.5 7.7c1.2-.1 2.4-.8 3-1.6"/></>,
    carbs: <><path d="M2.6 10.2h18.8c-.5 7-3.6 10.2-9.4 10.2S3.1 17.2 2.6 10.2Z"/><path d="M12 10c0-3 1.8-5 4.8-5.2M10 8.2c-.4-2-1.7-3-3.7-3.3M16.2 8c1.5-.1 2.8-.8 3.6-2.1"/></>,
    progress: <><rect x="3" y="13" width="3.2" height="7.5" rx=".7"/><rect x="10.4" y="8.8" width="3.2" height="11.7" rx=".7"/><rect x="17.8" y="3" width="3.2" height="17.5" rx=".7"/></>,
    sleep: <><path d="M3 15v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3M4 10V6a1.4 1.4 0 0 1 1.4-1.4h13.2A1.4 1.4 0 0 1 20 6v4M2 19v-3c0-.6.4-1 1-1h18c.6 0 1 .4 1 1v3h-3v-1.5H5V19Z"/><path d="M8 8h2m4 0h2"/></>,
    alfred: <><path d="M11.5 3.7c.8 4.9 3.7 7.5 8.1 8.4-4.4.9-7.3 3.5-8.1 8.2-.9-4.7-3.7-7.3-8.2-8.2 4.5-.9 7.3-3.5 8.2-8.4Z"/><path d="M20 2.8v4.1m-2.1-2h4.2M4 4.2h.1m15.6 15h.1"/></>,
    alfredFilled: <><path d="M11.2 2.7c1 5.3 4.1 8.1 9 9.2-4.9 1.1-8 3.9-9 9.1-1-5.2-4.2-8-9-9.1 4.8-1.1 8-3.9 9-9.2Zm9.5-1c.3 1.5 1.1 2.3 2.5 2.6-1.4.3-2.2 1.1-2.5 2.6-.3-1.5-1.1-2.3-2.5-2.6 1.4-.3 2.2-1.1 2.5-2.6Z" fill="currentColor" stroke="none"/></>,
    send: <path d="m21 3-18 7.5 7 2.4 2.6 7.1L21 3Zm-10 9 5.3-4.8" fill="currentColor" strokeWidth="1.4"/>,
  }
  if (Object.hasOwn(drawn,name)) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawn[name as keyof typeof drawn]}</svg>
  }
  if (name === 'steps') return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 5a3 3 0 0 1 6 0v5c0 1.4-1 2.5-1 3.5H5c0-1-1.5-3-1.5-4.5zm1.5 11h3.5v2.3a1.75 1.75 0 0 1-3.5 0zM14 6.5a3 3 0 0 1 6 0v4c0 1.4-1.5 3.5-1.5 4.5H15c0-1-1-2.1-1-3.5zM15 17.5h3.5v2.3a1.75 1.75 0 0 1-3.5 0z"/></svg>
  if (name === 'protein') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 13c.9-2.4 1.3-4.6 2.3-6.3l1.9-3.1a2 2 0 0 1 2.1-.9l2.7.7a1.6 1.6 0 0 1 .8 2.6l-1 1.2-2.7-.7-1.5 3.5m.1 2.4c1.2-1.4 3.2-1.5 4.9-.6 1.4-.9 4.7-.4 5.3 1.8.6 2.5-2 5.2-5.4 6.1-2.7.7-7.5 1.2-11.1-.3-1.9-.8-2.1-3.5-1.1-5.5l2-4.1"/></svg>
  }
  const Component = icons[name]
  return <Component size={size} stroke={1.65} aria-hidden="true" />
}
export const asset = (name: string) => import.meta.env.BASE_URL + 'assets/' + name

export function Ring({value,size,stroke,children,variant='standard'}:{value:number;size:number;stroke:number;children?:ReactNode;variant?:string}) {
  const arcId=useId()
  const radius = (size-stroke)/2
  const length = 2*Math.PI*radius
  return <div className={'ring '+variant} style={{'--ring-size':size+'px'} as CSSProperties}>
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <defs><linearGradient id={arcId} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--arc)"/><stop offset="1" stopColor="var(--arc-end,var(--arc))"/></linearGradient></defs>
      <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="var(--track)" strokeWidth={stroke}/>
      {value>0 && <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={`url(#${arcId})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${length*Math.min(100,value)/100} ${length}`} transform={`rotate(-90 ${size/2} ${size/2})`}/>}
    </svg>
    {children && <div className="ring-content">{children}</div>}
  </div>
}

export function Calendar({ day, change, showPlan, plannedDays = [] }: {
  day: string
  change: (value: string) => void
  showPlan?: boolean
  plannedDays?: readonly number[]
}) {
  const today = dateKey()
  return <div className="calendar" aria-label="Week">
    {daysOfWeek(day).map(key => {
      const date = dayDate(key)
      const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })
      const status = plannedDays.includes((date.getDay() + 6) % 7) ? 'Train'
        : key === today ? 'Today' : plannedDays.length ? 'Rest' : 'Open'
      return <button type="button" key={key} aria-pressed={day === key} onClick={() => change(key)}
        aria-label={`${weekday} ${date.getDate()}`} aria-description={showPlan ? status : undefined}
        aria-current={key === today ? 'date' : undefined}>
        <span>{weekday}</span><strong>{date.getDate()}</strong>
        {showPlan && <small>{status}</small>}
      </button>
    })}
  </div>
}
export function SectionTitle({title,action,onClick,icon}:{title:string;action?:string;onClick?:()=>void;icon?:Glyph}) {
  const body=<><span>{icon && <Icon name={icon} size={18}/>}<strong>{title}</strong></span>{onClick && <span className="section-action">{action}<Icon name="right" size={16}/></span>}</>
  return onClick ? <button type="button" className="section-title" onClick={onClick} aria-label={action ?? title}>{body}</button> : <h2 className="section-title">{body}</h2>
}
export function Row({icon,label,description,end,onClick,href,arrow=false}:{icon:Glyph;label:ReactNode;description?:string;end?:ReactNode;onClick?:()=>void;href?:string;arrow?:boolean}) {
  const body = <>
    <i><Icon name={icon}/></i>
    <span className="row-content">
      <span className="row-label">{label}{description && <small>{description}</small>}</span>
      {end !== undefined && <>{' '}<span className="row-end">{end}</span></>}
      {arrow && <Icon name="right" size={15}/>}
    </span>
  </>
  if (href) return <a className="row" href={href}>{body}</a>
  return onClick ? <button type="button" className="row" onClick={onClick}>{body}</button> : <div className="row">{body}</div>
}
export function Metric({name,icon,value,target,unit='',onClick,large=false}:{name:string;icon:Glyph;value:number;target:number;unit?:string;onClick:()=>void;large?:boolean}) {
  return <button type="button" className={'panel metric '+(large?'metric-large':'')} onClick={onClick}>
    <span className="metric-text"><small><Icon name={icon} size={large?16:14}/>{name}</small><strong>{formatNumber(value)}{unit && ' '+unit}</strong>{target>0 && <span>/ {formatNumber(target)}{unit && ' '+unit}</span>}</span>
    <Ring value={percent(value,target)} size={large?39:24} stroke={large?4:2.6} variant={large?'standard':'macro-ring'}/>
  </button>
}
export const macros = [{key:'protein',title:'Protein'},{key:'carbs',title:'Carbs'},{key:'fat',title:'Fats'}] as const
export function Macros({totals,goals,open}:{totals:Totals;goals:Goals;open:()=>void}) {
  return <div className="grid three macros">{macros.map(({key,title})=><Metric key={key} name={title} icon={key} value={totals[key]} target={goals[key]} unit="g" onClick={open}/>)}</div>
}

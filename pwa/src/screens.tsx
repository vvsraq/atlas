import { AnimatedNumber } from './AnimatedNumber'
import { countRecordsInRange } from './workoutRecords'
import { type nextPlannedWorkout } from './interfaceSettings'
import { nutritionLearnHref } from './nutrition/topics'
import { useMemo, useState } from 'react'
import { daysOfWeek, demoDay, formatDate, formatNumber as fmt, percent, shiftDay, type DayLog, type Goals, type Meal, type Profile as Person, type Totals, type Workout } from './data'
import { asset, Calendar, Icon, macros, Ring, Row, SectionTitle } from './scene'
import { appName } from './brand'
import { HydrationPanel } from './Hydration'
import { waterLabel, type HydrationSummary } from './nutrition/hydration'
import { DiaryMeals, EnergyPanel, MacroBars, MicroPanel } from './Diary'
import type { MealSlot } from './nutrition/diary'
import type { EffectiveTargets } from './nutrition/targets'

export type Dashboard = {day:string; setDay:(day:string)=>void; totals:Totals; goals:Goals; log:DayLog; demo:boolean}
type HomeProps = Dashboard & {hydration:HydrationSummary; empty:boolean; history:Workout[]; detailed:boolean; plan:ReturnType<typeof nextPlannedWorkout>; plannedDays:number[]; workoutDone:boolean; session:{name:string; logged:number}|null; go:(route:string)=>void; action:(key:string)=>void}
const mealsLogged = (totals: Totals) => totals.calories > 0 || totals.protein > 0 || totals.carbs > 0 || totals.fat > 0

export function Home({day,setDay,totals,goals,log,demo,hydration,empty,history,detailed,plan,plannedDays,workoutDone,session,go,action,weightKg,cardioMinutes,cardioLogged,cardioGoal,sleepAverageHours,sleepQuality}:HomeProps & {
  weightKg?: number; cardioMinutes: number; cardioLogged: boolean; cardioGoal?: number; sleepAverageHours?: number; sleepQuality?: number
}) {
  const { targetMl, totalMl, estimated, hasEntries, unit } = hydration
  const waterGoalMet = Boolean(targetMl && totalMl >= targetMl)
  const sessionName=session?.name.trim()||'Workout'
  const sessionDetail=session?.logged?session.logged+' set'+(session.logged===1?'':'s')+' logged':'No sets logged yet'
  const first = empty && !session
  const latest = history.reduce<Workout | undefined>((latest, workout) => (
    workout.day <= day && (!latest || workout.day >= latest.day) ? workout : latest
  ), undefined)
  const week = daysOfWeek(day)
  const weekStart = week[0]
  const weekEnd = week[6]
  const weekly = useMemo(() => {
    if (!detailed) return undefined
    const recent = history.filter(workout => workout.day >= weekStart && workout.day <= weekEnd)
    return {
      sets: recent.reduce((count, workout) => count + workout.sets.length, 0),
      sessions: recent.length,
      records: countRecordsInRange(history, weekStart, weekEnd),
    }
  }, [detailed, history, weekStart, weekEnd])
  return <div className="home screen">
    <div className="screen-heading"><h1>Home</h1><p>{formatDate(day)} · {detailed ? 'Expert' : 'Beginner'}</p></div>
    <Calendar day={day} change={setDay} showPlan plannedDays={plannedDays} />
    <section className="panel training home-next">
      <p className="eyebrow">Training</p>
      <h2 className={first ? undefined : "next-session-name"}>{session ? sessionName : first ? 'Select workout' : plan?.name ?? (demo && day === demoDay ? 'Torso' : 'Select workout')}</h2>
      <p className="form-note">{session ? sessionDetail : first ? 'No workout logged.'
        : plan?.exercises.length ? `${plan.exercises.length} moves` : demo && day === demoDay ? 'Back · Shoulders · Chest' : 'No workout logged.'}</p>
      <button className="primary" type="button" aria-label={session ? 'Resume workout' : 'Start workout'} onClick={() => action('workout')}>
        {session ? 'Resume workout' : 'Select workout'}
      </button>
      {first && <a className="secondary" href="#/training/splits">Pick a plan</a>}
    </section>
    <div className="home-board">
      <button type="button" className="panel home-tile metric" onClick={() => go('calories')}>
        <span className="tile-label">Calories</span>
        <span className="tile-figure metric-text"><strong><AnimatedNumber value={totals.calories} /></strong><small>kcal</small></span>
        <span className="tile-note">{!mealsLogged(totals) ? 'No log' : goals.calories > 0 ? `of ${fmt(goals.calories)}` : 'Logged'}</span>
      </button>
      <button type="button" className="panel home-tile" onClick={() => go('nutrition')}>
        <span className="tile-label">Macros</span>
        {(['protein', 'carbs', 'fat'] as const).map(key => <span key={key} className="macro-line">
          <b>{key}</b><span>{fmt(totals[key])}{goals[key] > 0 ? `/${fmt(goals[key])}` : ''} g</span>
        </span>)}
      </button>
      <div className="panel home-tile metric">
        <span className="tile-label">Weight</span>
        <span className="tile-figure metric-text"><strong>{weightKg === undefined ? '—' : fmt(weightKg)}</strong><small>kg</small></span>
        <span className="tile-note">{weightKg === undefined ? 'No log' : 'Latest'}</span>
        <button type="button" className="text-button" onClick={() => action('weight')}>Log weight</button>
      </div>
      <div className="panel home-tile metric">
        <button type="button" className="tile-open" onClick={() => go('steps')}>
          <span className="tile-label">Steps</span>
          <span className="tile-figure metric-text"><strong><AnimatedNumber value={log.steps ?? 0} /></strong></span>
          <span className="tile-note">{log.steps === undefined ? 'No log' : goals.steps > 0 ? ((log.steps ?? 0) >= goals.steps ? 'Goal hit' : percent(log.steps ?? 0, goals.steps) + '%') : 'Logged'}</span>
        </button>
        <button type="button" className="text-button" onClick={() => action('steps')}>Log steps</button>
      </div>
      <div className="panel home-tile metric">
        <span className="tile-label">Cardio</span>
        <span className="tile-figure metric-text"><strong>{cardioLogged ? cardioMinutes : '—'}</strong><small>min</small></span>
        <span className="tile-note">{!cardioLogged ? 'No log' : cardioGoal ? `${cardioMinutes}/${fmt(cardioGoal)}` : 'This week'}</span>
        <button type="button" className="text-button" onClick={() => action('cardio')}>Log cardio</button>
      </div>
      <div className="panel home-tile metric">
        <span className="tile-label">Sleep</span>
        <span className="tile-figure metric-text"><strong>{log.sleep === undefined ? '—' : fmt(log.sleep)}</strong><small>h</small></span>
        <span className="tile-note">{log.sleep === undefined ? 'No log' : sleepQuality ? `${sleepQuality}/5` : 'Not rated'}{sleepAverageHours !== undefined ? ` · ${fmt(Number(sleepAverageHours.toFixed(1)))}` : ''}</span>
        <button type="button" className="text-button" onClick={() => action('sleep')}>Log sleep</button>
      </div>
    </div>
    <a className="alfred-fab" href="#/alfred">Alfred</a>
    {empty ? (
      <section className="panel home-journal">
        <h2>Your journal</h2>
        <strong>Nothing logged yet.</strong>
        <p className="form-note">Finish a workout to see recent sets here.</p>
        <div className="journal-example">
          <p className="eyebrow">Example</p>
          <div><span>Lat pulldown</span><span>90 lb × 10</span></div>
        </div>
      </section>
    ) : (latest || weekly?.sessions) ? (
      <section className="panel home-journal">
        <h2>{weekly ? 'Sets this week' : 'Last time'}</h2>
        {weekly && <p className="form-note">{formatDate(weekStart)} – {formatDate(weekEnd)}</p>}
        {weekly ? (
          <div className="weekly-summary">
            <span><strong>{weekly.sets}</strong> sets</span>
            <span><strong>{weekly.sessions}</strong> sessions</span>
            <span><strong>{weekly.records}</strong> PRs</span>
          </div>
        ) : latest?.sets.slice(0, 3).map(set => (
          <div className="journal-set" key={set.id}><span>{set.exercise}</span><span>{fmt(set.weight)} lb × {set.reps}</span></div>
        ))}
      </section>
    ) : null}
    <section className="panel list overview">
      <SectionTitle title="Quick log" />
      <Row icon="nutrition" label="Log meal" arrow onClick={() => action('meal')} />
      <Row icon="steps" label="Log steps" description={log.steps === undefined ? undefined : `${fmt(log.steps)} logged`}
        arrow onClick={() => action('steps')} />
      <Row icon="sleep" label="Log sleep" description={log.sleep === undefined ? undefined : `${log.sleep} hr logged`}
        arrow onClick={() => action('sleep')} />
      <Row icon="water" label={targetMl ? `Hydration (${estimated ? 'est. ' : ''}${waterLabel(targetMl, unit)})` : 'Hydration'}
        description={hasEntries ? `${waterLabel(totalMl, unit)} logged` : undefined}
        end={targetMl ? <><Icon name={waterGoalMet ? 'checkCircle' : 'circle'} size={16} />
          <span className="visually-hidden">{waterGoalMet ? 'Target reached' : 'Target not reached'}</span></> : undefined}
        onClick={() => action('water')} />
    </section>
    <section className="panel list" aria-label="Journal links">
      <Row icon="nutrition" label="Nutrition" description="Diary and Learn" arrow href="#/nutrition" />
      <Row icon="progress" label="Progress" description={workoutDone ? 'Workout logged for this day' : 'Training and daily logs'} arrow href="#/progress" />
      <Row icon="workouts" label="Training" arrow href="#/training" />
    </section>
  </div>
}

export function Nutrition({day,setDay,totals,goals,meals,targets,burned,go,openMeals,openMeal,openTotals,openScanner,openTargets,addToSlot,hydration,openWater,openHydrationSettings,openSavedFoods,openCopy,removeMeal,detailed}:Dashboard & {
  detailed:boolean; removeMeal:(meal:Meal)=>void; meals:Meal[]; targets:EffectiveTargets; burned?:number; go:(route:string)=>void; openMeals:()=>void; openMeal:(meal:Meal)=>void; openTotals:()=>void; openScanner:()=>void
  openTargets:()=>void; addToSlot:(slot:MealSlot)=>void
  hydration:HydrationSummary; openWater:()=>void; openHydrationSettings:()=>void; openSavedFoods:()=>void; openCopy:()=>void
}) {
  return <div className="nutrition screen">
    <div className="screen-heading nutrition-heading">
      <div>
        <h1 tabIndex={-1}>Nutrition</h1>
        <p className="level-label">{detailed ? 'Expert' : 'Beginner'}</p>
      </div>
      <div className="nutrition-heading-actions">
        <button className="secondary" onClick={openScanner}><Icon name="camera" size={18}/> Scan</button>
        <a className="reference-link nutrition-learn-link" href={nutritionLearnHref}>Learn</a>
      </div>
    </div>
    <Calendar day={day} change={setDay}/>
    {!detailed && <section className="panel training nutrition-hero">
      <h2>Food diary</h2>
      <p className="form-note">{meals.length ? `${meals.length} ${meals.length === 1 ? 'meal' : 'meals'} logged` : 'Log a meal to start this day’s diary.'}</p>
      <button className="primary" onClick={openSavedFoods}>Add food</button>
      <button className="text-button simple-energy-link" onClick={() => go('calories')}>
        Today’s Intake {fmt(totals.calories)} kcal{goals.calories > 0 ? ` / ${fmt(goals.calories)} kcal` : ''}
      </button>
    </section>}
    {detailed && <button className="panel intake" onClick={()=>go('calories')}><span><small>Today’s Intake</small><strong>{fmt(totals.calories)} kcal</strong>{goals.calories>0 && <span>/ {fmt(goals.calories)} kcal</span>}</span>
      <Ring value={percent(totals.calories,goals.calories)} size={60} stroke={6}><b>{goals.calories>0?percent(totals.calories,goals.calories)+'%':<Icon name="nutrition"/>}</b></Ring>
    </button>}
    {detailed && <MacroBars totals={totals} targets={targets} open={openTotals} />}
    <DiaryMeals meals={meals} openMeals={openMeals} openMeal={openMeal} add={addToSlot}
      openSavedFoods={openSavedFoods} openCopy={openCopy} remove={removeMeal} />
    <HydrationPanel hydration={hydration} open={openWater} settings={openHydrationSettings} />
    {detailed ? <>
      <MicroPanel meals={meals} targets={targets} openTargets={openTargets} />
      <EnergyPanel totals={totals} targets={targets} burned={burned} openTargets={openTargets} />
    </> : <details className="panel nutrition-details"><summary>Energy, macros and micronutrients</summary>
        <EnergyPanel totals={totals} targets={targets} burned={burned} openTargets={openTargets} />
        <MacroBars totals={totals} targets={targets} open={openTotals} />
        <MicroPanel meals={meals} targets={targets} openTargets={openTargets} />
      </details>}
  </div>
}

const stepBars=[50,42,39,40,55,98,105,290,650,492,305,225,452,963,1208,1490,2260,1345,1470,783,320,265,286,108]
const caloriePoints=[50,120,120,150,200,250,290,340,390,420,440,470,490,550,650,750,800,820,820,870,910,940,1060,1170,1210,1270,1320,1390,1540,1590,1640,1680,1810,1910,1980,2000,2080,2150,2200,2250,2340]
const hours=['12 AM','3 AM','6 AM','9 AM','12 PM','3 PM','6 PM','9 PM']

function Chart({type,sample,goal}:{type:'bars'|'area';sample:boolean;goal:number}) {
  const [selected,setSelected]=useState(caloriePoints.length-1)
  if (!sample) return <p className="chart-empty">No hourly readings for this date.</p>
  const area=type==='area'
  const width=342, left=32, right=338, top=11, bottom=area?122:104
  const max=area?2800:2500, ticks=area?7:5
  const points=caloriePoints.map((value,index)=>[left+(right-left)*index/(caloriePoints.length-1),bottom-(bottom-top)*value/max])
  const line=points.map(([x,y])=>`${x},${y}`).join(' ')
  const [dotX,dotY]=points[selected]
  return <svg className={'chart '+type} viewBox={`0 0 ${width} ${bottom+18}`} role="img" aria-label={area?'Demo cumulative calorie burn': 'Demo hourly steps'}>
    <defs><linearGradient id={type+'-fill'} x2="0" y2="1"><stop stopColor="var(--ink)" stopOpacity=".83"/><stop offset="1" stopColor="var(--muted)" stopOpacity=".17"/></linearGradient><linearGradient id="step-fill" x2="0" y2="1"><stop stopColor="var(--ink)"/><stop offset="1" stopColor="var(--muted)"/></linearGradient></defs>
    {Array.from({length:ticks+1},(_,index)=>{
      const y=top+(bottom-top)*index/ticks
      return <g key={index}><text x={left-5} y={y+3.2} textAnchor="end">{fmt(max-(max/ticks)*index)}</text><line x1={left} x2={right} y1={y} y2={y} className={index===0 && area && goal===2800?'guide':''}/></g>
    })}
    {hours.map((hour,index)=><text key={hour} x={left+(right-left)*(index*3+.55)/24} y={bottom+14} textAnchor="middle">{hour}</text>)}
    {area ? <>
      <polygon points={`${left},${bottom} ${line} ${right},${bottom}`} fill="url(#area-fill)"/>
      <polyline points={line} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      <circle cx={dotX} cy={dotY} r="3.2" fill="var(--ink)"/>
      <g transform={`translate(${Math.max(left,Math.min(dotX-29,right-55))},${dotY-19})`}><rect width="57" height="16" rx="3" fill="var(--surface)" stroke="var(--border)" strokeWidth=".75"/><text x="28.5" y="11" textAnchor="middle">{fmt(caloriePoints[selected])} kcal</text></g>
      {points.map(([x],index)=><rect key={index} x={x-5} y={top} width="10" height={bottom-top} fill="transparent" onPointerDown={()=>setSelected(index)}/>)}
    </> : stepBars.map((value,index)=>{
      const amount=(bottom-top)*value/max
      return <rect key={index} x={left+3+index*(right-left)/24} y={bottom-amount} width="7.8" height={amount} rx="1.5" fill="url(#step-fill)"/>
    })}
  </svg>
}

export function Steps({day,log,goals,demo,go,action,info}:Dashboard & {go:(route:string)=>void;action:(key:string)=>void;info:(title:string,text:string)=>void}) {
  const steps=log.steps??0, sample=demo && day===demoDay
  return <div className="steps screen wide">
    <div className="detail-title"><button className="back" aria-label="Back to Home" onClick={()=>go('')}><Icon name="left" size={25}/></button><h1>Steps</h1></div>
    <p className="steps-date">{formatDate(day)}</p>
    <div className="steps-hero"><Ring value={percent(steps,goals.steps)} size={189} stroke={15}>
      <Icon name="walk" size={33}/><strong>{fmt(steps)}</strong>{goals.steps>0 && <><span>/ {fmt(goals.steps)}</span><small>{percent(steps,goals.steps)}% Complete</small></>}
    </Ring></div>
    <div className="grid three step-stats">
      {([{name:'Goal',value:goals.steps,icon:'steps',open:()=>action('goals')},{name:'Completed',value:steps,icon:'checkCircle',open:()=>action('steps')},{name:'Remaining',value:Math.max(0,goals.steps-steps),icon:'dashed',open:()=>info('Remaining steps',goals.steps?'Your goal minus recorded steps for this date.':'Set a step goal in Profile.')} ] as const).map(stat=><button className="panel step-stat" key={stat.name} onClick={stat.open}><span><Icon name={stat.icon}/>{stat.name}</span><strong>{fmt(stat.value)}</strong></button>)}
    </div>
    <section className="panel chart-panel steps-chart"><div className="chart-title"><h2>Hourly Activity</h2><span>{fmt(steps)} steps</span></div><Chart type="bars" sample={sample} goal={goals.steps}/></section>
    <section className="panel list insights"><SectionTitle title="Step Insights"/>
      <Row icon="calories" label="Most Active" end={sample?'3 PM – 4 PM (2,340 steps)':'—'} arrow onClick={()=>info('Most Active',sample?'Demo hourly readings peak between 3 PM and 4 PM.':'Hourly readings are unavailable for manual entries.')}/>
      <Row icon="progress" label="Daily Average (7 days)" end={sample?'14,280 steps':'View Progress'} arrow onClick={()=>go('progress')}/>
      <Row icon="calendar" label="This Week Total" end={sample?'99,960 steps':'View Progress'} arrow onClick={()=>go('progress')}/>
    </section>
  </div>
}
export function Calories({day,setDay,totals,goals,demo,go,info}:Dashboard & {go:(route:string)=>void;info:(title:string,text:string)=>void}) {
  const value=totals.calories, goal=goals.calories, sample=demo && day===demoDay
  return <div className="calories screen wide">
    <div className="detail-title"><button className="back" aria-label="Back to Home" onClick={()=>go('')}><Icon name="left" size={25}/></button><div><h1>Calories</h1><p>{formatDate(day)}</p></div>
      <div className="date-arrows"><button aria-label="Previous day" onClick={()=>setDay(shiftDay(day,-1))}><Icon name="left" size={16}/></button><button aria-label="Next day" onClick={()=>setDay(shiftDay(day,1))}><Icon name="right" size={16}/></button></div>
    </div>
    <section className="panel calorie-hero">
      <Ring value={percent(value,goal)} size={174} stroke={12} variant="calorie-ring"><Icon name="calories" size={30}/><strong>{fmt(value)}</strong>{goal>0 && <><span>of {fmt(goal)} kcal</span><small>{Math.floor(value/goal*100)}%</small></>}</Ring>
      <div className="grid three calorie-stats">
        {([
          { name: 'Daily Goal', value: goal, icon: 'goal' },
          { name: 'Consumed', value, icon: 'food' },
          { name: 'Remaining', value: Math.max(0, goal - value), icon: 'calories' },
        ] as const).map(stat => (
          <div key={stat.name}>
            <Icon name={stat.icon}/>
            <strong>{!goal && stat.name !== 'Consumed'
              ? '—'
              : <>{fmt(stat.value)}<small> kcal</small></>}
            </strong>
            <span>{stat.name}</span>
          </div>
        ))}
      </div>
    </section>
    <section className="panel chart-panel calorie-chart">
      <div className="chart-title"><h2>Calorie Burn {sample && <span>(Total: 2,340 kcal)</span>}</h2><button aria-label="About calorie burn" onClick={()=>info('Calorie Burn','This sample burn chart is separate from logged food intake. '+appName+' has no wearable connection in this build.')}><Icon name="info" size={17}/></button></div>
      <Chart type="area" sample={sample} goal={goal}/>
    </section>
    <section className="panel list breakdown"><SectionTitle title="Calories Breakdown"/>
      <Row icon="calories" label={<>Basal Metabolic Rate (BMR) <Icon name="info" size={13}/></>} end={sample?'1,720 kcal':'—'} onClick={()=>info('Basal Metabolic Rate','This is an illustration of resting energy use from the demo. No personal estimate has been calculated.')}/>
      <Row icon="workouts" label="Activity & Exercise" end={sample?'480 kcal':'—'}/>
      <Row icon="walk" label="Daily Movement (NEAT)" end={sample?'140 kcal':'—'}/>
    </section>
  </div>
}

export function Profile({person,demo,goals,totals,log,workoutCount,action,onPhoto}:{
  person:Person;demo:boolean;goals:Goals;totals:Totals;log:DayLog;workoutCount:number;action:(key:string)=>void;onPhoto:(file:File)=>void
}) {
  const values={...totals,steps:log.steps??0}
  const daily=[{key:'steps',title:'Steps',icon:'shoe'},{key:'calories',title:'Calories',icon:'calories'},...macros.map(item=>({...item,icon:item.key}))] as const
  const settings=[['bell','Notifications','notifications'],['sliders','Goal & Plan Settings','goals'],['apple','Nutrition Preferences','preferences'],['sleep','Sleep Tracking','sleep'],['watch','Health Integrations','integrations'],['shield','Privacy & Account','privacy']] as const
  return <div className="profile screen">
    <div className="screen-heading"><h1>Profile</h1></div>
    <div className="identity">
      <div className="avatar">{person.photo ? <img src={person.photo.startsWith('data:')?person.photo:asset(person.photo)} alt=""/> : <Icon name="profile" size={42}/>}
        <label className="camera" aria-label="Change profile photo"><Icon name="camera" size={15}/><input type="file" aria-label="Choose profile photo" accept="image/png,image/jpeg,image/webp" onChange={event=>{const file=event.currentTarget.files?.[0]; if(file)onPhoto(file);event.currentTarget.value=''}}/></label>
      </div>
      <div className="identity-name"><strong>{person.name||'Your profile'}</strong>{person.handle && <span>{person.handle}</span>}{person.bio && <span>{person.bio}</span>}</div>
      <button className="edit-profile" onClick={()=>action('profile')}><Icon name="edit" size={14}/>Edit Profile</button>
    </div>
    <section className="panel profile-stats">
      {([{icon:'workouts',value:demo?fmt(128+workoutCount):fmt(workoutCount),label:'Workouts'},{icon:'calories',value:demo?'213K':fmt(totals.calories),label:'Calories'},{icon:'shoe',value:demo?'1.1M':fmt(log.steps??0),label:'Steps'},{icon:'trend',value:demo?'24 wk':'—',label:'Streak'}] as const).map(stat=><div key={stat.label}><Icon name={stat.icon} size={18}/><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
    </section>
    <section className="panel list goals"><SectionTitle title="Daily Goals" action="Edit Goals" onClick={()=>action('goals')}/>
      {daily.map(({key,title,icon})=>{
        const value=percent(values[key],goals[key])
        const suffix=key==='steps'||key==='calories'?'':' g'
        return <div className="goal-line" key={key}><Icon name={icon}/><span>{title}</span><div><span><b>{fmt(values[key])}{suffix}</b>{goals[key]>0?' / '+fmt(goals[key])+suffix:''}</span><meter aria-label={title+' goal'} min="0" max="100" value={Math.min(value,100)}/></div><small>{goals[key]>0?value+'%':'—'}</small></div>
      })}
    </section>
    <section className="panel list settings"><SectionTitle title="Settings"/>{settings.map(([icon,label,key])=><Row key={key} icon={icon} label={label} arrow onClick={()=>action(key)}/>)}</section>
  </div>
}

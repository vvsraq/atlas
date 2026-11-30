import { parseRir, personalRecords, prHint } from './workoutRecords'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { nutrients, uid, type Goals, type Meal, type Profile, type Workout } from './data'
import { equipmentLabels } from './exercises/catalog'
import { MuscleDiagram } from './MuscleDiagram'
import { exerciseByName, suggestExercises } from './exercises/query'
import { Icon } from './scene'
import { fromWaterMl, toWaterMl, type HydrationSummary } from './nutrition/hydration'
import { mealSlots, slotForTime, slotLabels, slotOf, type MealSlot } from './nutrition/diary'
import { microDefs, microGroups, type Micros } from './nutrition/micronutrients'
import { activityLabels, activityLevels, calculateTargets, cmPerInch, goalChoices, goalLabels as bodyGoalLabels, lbPerKg, limits, macroKeys, sexLabels, sexes, validBody, type Activity, type BodyProfile, type GoalChoice, type Sex, type TargetOverrides, type UnitSystem } from './nutrition/targets'
import { sameDraft, validDraftSet, validTempo, validateFinishedWorkout, type DraftSet, type DraftWorkout } from './session'

export function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  useEffect(()=>{
    const element=dialog.current
    element?.showModal()
    return ()=>element?.close()
  },[])
  return <motion.dialog ref={dialog} className="sheet"
    initial={reduced ? false : { y: 28, opacity: 0.82 }} animate={{ y: 0, opacity: 1 }}
    transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 270, damping: 30 }} aria-labelledby="sheet-title" onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}}>
    <div className="sheet-body"><motion.button className="sheet-grabber" type="button" aria-label="Dismiss sheet" drag="y"
      dragConstraints={{ top: 0, bottom: 24 }} dragSnapToOrigin onClick={close}
      onDragEnd={(_, { offset, velocity }) => { if (offset.y > 46 || velocity.y > 500) close() }} /><header><h2 id="sheet-title">{title}</h2><button aria-label="Close" className="icon-button" onClick={close}><Icon name="x" size={19}/></button></header>{children}</div>
  </motion.dialog>
}

const numberValue=(form:FormData,key:string) => {
  const value=String(form.get(key)??'').trim()
  return value===''?undefined:Number(value)
}
const stringValue=(form:FormData,key:string) => String(form.get(key)??'').trim()
const submit=(event:FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  return new FormData(event.currentTarget)
}
const nutrientLabels={calories:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fats (g)'}
export const goalLabels={...nutrientLabels,steps:'Steps',sleep:'Sleep (hours)'}
export function MealForm({day,meal,slot,onSave}:{day:string;meal?:Meal;slot?:MealSlot;onSave:(meal:Meal)=>void}) {
  const [error,setError]=useState('')
  const [id]=useState(()=>meal?.id??uid())
  const [initialSlot]=useState(()=>meal?slotOf(meal):slot??slotForTime())
  return <form onSubmit={event=>{
    const form=submit(event)
    const name=stringValue(form,'name')
    if(!name){setError('Enter a meal name.');return}
    const values=Object.fromEntries(nutrients.map(key=>[key,numberValue(form,key)]))
    const micros:Micros={}
    for(const item of microDefs){
      const value=numberValue(form,'micro-'+item.key)
      if(value!==undefined&&Number.isFinite(value)&&value>=0)micros[item.key]=value
    }
    const chosen=stringValue(form,'slot')
    const next:Meal={id,day:meal?.day??day,name,photo:meal?.photo,slot:mealSlots.find(item=>item===chosen)??initialSlot,...values}
    if(Object.keys(micros).length)next.micros=micros
    if(meal?.source)next.source=meal.source
    onSave(next)
  }}>
    <label>Meal name<input name="name" defaultValue={meal?.name} placeholder="e.g. Chicken and rice" maxLength={100} required/></label>
    <label>Meal group<select name="slot" defaultValue={initialSlot}>{mealSlots.map(item=><option key={item} value={item}>{slotLabels[item]}</option>)}</select></label>
    <p className="form-note">You can save a meal by name. Nutrition details are optional.</p>
    <div className="form-grid">{nutrients.map(key=><label key={key}>{nutrientLabels[key]}<input name={key} type="number" inputMode="decimal" min="0" max="25000" step=".01" defaultValue={meal?.[key]}/></label>)}</div>
    <details className="micro-fields"><summary>Vitamins and minerals (optional)</summary>
      <p className="form-note">Leave a field blank if you don’t know it. Blank is saved as no data, not zero.</p>
      {microGroups.map(group=><div key={group}><h3>{group}</h3><div className="form-grid">{microDefs.filter(item=>item.group===group).map(item=>
        <label key={item.key}>{item.label} ({item.unit})<input name={'micro-'+item.key} type="number" inputMode="decimal" min="0" max="100000" step="any" defaultValue={meal?.micros?.[item.key]}/></label>)}</div></div>)}
    </details>
    {error && <p className="error" role="alert"><span aria-hidden="true">⚠ </span>Error: {error}</p>}
    <button className="primary" type="submit">Save Meal</button>
  </form>
}

const fmtNum=(value:number)=>value.toLocaleString('en-US',{maximumFractionDigits:2})
const shown=(value:number|undefined,digits=1)=>value===undefined?'':String(Number(value.toFixed(digits)))

export function TargetsForm({body,overrides,onSave}:{body?:BodyProfile;overrides?:TargetOverrides;onSave:(body:BodyProfile|undefined,overrides:TargetOverrides|undefined)=>void}) {
  const [units,setUnits]=useState<UnitSystem>(body?.units??'imperial')
  const toDisplay=(b:BodyProfile|undefined,u:UnitSystem)=>({
    height:b?shown(u==='metric'?b.heightCm:b.heightCm/cmPerInch):'',
    weight:b?shown(u==='metric'?b.weightKg:b.weightKg*lbPerKg):'',
  })
  const [height,setHeight]=useState(()=>toDisplay(body,units).height)
  const [weight,setWeight]=useState(()=>toDisplay(body,units).weight)
  const [age,setAge]=useState(body?String(body.age):'')
  const [sex,setSex]=useState<Sex>(body?.sex??'female')
  const [activity,setActivity]=useState<Activity>(body?.activity??'light')
  const [goal,setGoal]=useState<GoalChoice|''>(body?.goal??'')
  const [error,setError]=useState('')
  const metric=units==='metric'
  const parsed=():BodyProfile|undefined=>{
    const h=Number(height),w=Number(weight),a=Number(age)
    if(height.trim()===''||weight.trim()===''||age.trim()==='')return
    const candidate:BodyProfile={units,heightCm:metric?h:h*cmPerInch,weightKg:metric?w:w/lbPerKg,age:a,sex,activity,...(goal?{goal}:{})}
    candidate.heightCm=Number(candidate.heightCm.toFixed(1));candidate.weightKg=Number(candidate.weightKg.toFixed(2))
    return validBody(candidate)?candidate:undefined
  }
  const candidate=parsed()
  const calculated=calculateTargets(candidate)
  const changeUnits=(next:UnitSystem)=>{
    if(next===units)return
    const h=Number(height),w=Number(weight)
    if(height.trim()!==''&&Number.isFinite(h))setHeight(shown(next==='metric'?h*cmPerInch:h/cmPerInch))
    if(weight.trim()!==''&&Number.isFinite(w))setWeight(shown(next==='metric'?w/lbPerKg:w*lbPerKg))
    setUnits(next)
  }
  return <form onSubmit={event=>{
    const form=submit(event)
    const filled=[height,weight,age].filter(item=>item.trim()!=='').length
    let nextBody:BodyProfile|undefined
    if(filled>0){
      nextBody=parsed()
      if(!nextBody){
        setError(filled<3?'Enter height, weight and age together, or leave all three blank.':`Check your measurements. Height must be ${limits.heightCm[0]}–${limits.heightCm[1]} cm, weight ${limits.weightKg[0]}–${limits.weightKg[1]} kg and age ${limits.age[0]}–${limits.age[1]}.`)
        return
      }
    }
    const next:TargetOverrides={}
    for(const key of macroKeys){
      const value=numberValue(form,'target-'+key)
      if(value!==undefined){
        if(!Number.isFinite(value)||value<=0||value>100000){setError('Targets must be greater than zero.');return}
        next[key]=value
      }
    }
    const micros:NonNullable<TargetOverrides['micros']>={}
    for(const item of microDefs){
      const value=numberValue(form,'target-micro-'+item.key)
      if(value!==undefined){
        if(!Number.isFinite(value)||value<=0||value>100000){setError('Targets must be greater than zero.');return}
        micros[item.key]=value
      }
    }
    if(Object.keys(micros).length)next.micros=micros
    onSave(nextBody,Object.keys(next).length?next:undefined)
  }}>
    <p className="form-note">Enter your measurements to get estimated targets. They stay on this device. Estimates are general and not medical advice.</p>
    <label>Units<select value={units} onChange={event=>changeUnits(event.target.value as UnitSystem)}><option value="imperial">Pounds and inches</option><option value="metric">Kilograms and centimeters</option></select></label>
    <div className="form-grid">
      <label>{metric?'Height (cm)':'Height (in)'}<input value={height} onChange={event=>setHeight(event.target.value)} type="number" inputMode="decimal" min="0" step="any"/></label>
      <label>{metric?'Weight (kg)':'Weight (lb)'}<input value={weight} onChange={event=>setWeight(event.target.value)} type="number" inputMode="decimal" min="0" step="any"/></label>
      <label>Age<input value={age} onChange={event=>setAge(event.target.value)} type="number" inputMode="numeric" min="0" step="1"/></label>
      <label>Sex used in the formula<select value={sex} onChange={event=>setSex(event.target.value as Sex)}>{sexes.map(item=><option key={item} value={item}>{sexLabels[item]}</option>)}</select></label>
    </div>
    <label>Activity level<select value={activity} onChange={event=>setActivity(event.target.value as Activity)}>{activityLevels.map(item=><option key={item} value={item}>{activityLabels[item]}</option>)}</select></label>
    <label>Goal (optional)<select value={goal} onChange={event=>setGoal(event.target.value as GoalChoice|'')}><option value="">No goal (maintain)</option>{goalChoices.map(item=><option key={item} value={item}>{bodyGoalLabels[item]}</option>)}</select></label>
    <div className="estimate" role="status" aria-live="polite">{calculated
      ? <><strong>Estimate: {fmtNum(calculated.calories)} kcal</strong><span>Protein {fmtNum(calculated.protein)} g · Carbs {fmtNum(calculated.carbs)} g · Fat {fmtNum(calculated.fat)} g</span><small>Resting {fmtNum(calculated.bmr)} kcal, maintenance about {fmtNum(calculated.maintenance)} kcal (Mifflin-St Jeor). Not medical advice.</small></>
      : <span>Enter height, weight and age to see an estimate.</span>}</div>
    <h3>Edit targets</h3>
    <p className="form-note">Leave a field blank to use the estimate. Anything you enter replaces it.</p>
    <div className="form-grid">{macroKeys.map(key=><label key={key}>{nutrientLabels[key]}<input name={'target-'+key} type="number" inputMode="decimal" min="0" step="any" defaultValue={overrides?.[key]} placeholder={calculated?String(calculated[key]):'Not set'}/></label>)}</div>
    <details className="micro-fields"><summary>Vitamin and mineral targets</summary>
      <p className="form-note">Blank uses a standard adult reference value once you have entered measurements.</p>
      {microGroups.map(group=><div key={group}><h3>{group}</h3><div className="form-grid">{microDefs.filter(item=>item.group===group).map(item=>
        <label key={item.key}>{item.label} ({item.unit})<input name={'target-micro-'+item.key} type="number" inputMode="decimal" min="0" step="any" defaultValue={overrides?.micros?.[item.key]} placeholder={String(item.reference)}/></label>)}</div></div>)}
    </details>
    {error && <p className="error" role="alert"><span aria-hidden="true">⚠ </span>Error: {error}</p>}
    <button className="primary" type="submit">Save Targets</button>
  </form>
}

const defaultSet=(exercise=''):DraftSet=>({id:uid(),exercise,reps:0,weight:null,done:false})
const amount=(value:string)=>{
  if(value.trim()==='')return 0
  const parsed=Number(value)
  return Number.isFinite(parsed)&&parsed>=0?parsed:0
}
const weightValue=(value:string):number|null=>{
  if(value.trim()==='')return null
  const parsed=Number(value)
  return Number.isFinite(parsed)&&parsed>=0?parsed:null
}
const asDraft=(workout:DraftWorkout):DraftWorkout=>({id:workout.id,day:workout.day,name:workout.name,sets:workout.sets})
export function WorkoutForm({day,workout,demo,detailed,history,onSave,onFinish,onDraft,onDiscard}:{
  day:string;workout?:DraftWorkout;demo:boolean;detailed:boolean;history:readonly Workout[];onSave?:(workout:Workout)=>void;onFinish?:(id:string)=>void;onDraft?:(workout:DraftWorkout)=>DraftWorkout|null|undefined;onDiscard?:()=>void
}) {
  const [focusedSet,setFocusedSet]=useState<string|null>(null)
  const [sets,setSets]=useState(()=>workout?.sets??[defaultSet(demo?'Lat pulldown':'')])
  const [name,setName]=useState(workout?.name??(demo?'Torso':''))
  const [error,setError]=useState('')
  const [epoch,setEpoch]=useState(0)
  const [id]=useState(()=>workout?.id??uid())
  const latest=useRef({name,sets})
  const [savedSet, setSavedSet] = useState<string>()
  const [restEnd, setRestEnd] = useState(0)
  const [rest, setRest] = useState(0)
  function startRest() {
    setRest(90)
    setRestEnd(Date.now() + 90_000)
  }
  useEffect(() => {
    if (!restEnd) return
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000))
      setRest(remaining)
      if (!remaining) window.clearInterval(timer)
    }, 250)
    return () => window.clearInterval(timer)
  }, [restEnd])
  const [echo,setEcho]=useState<DraftWorkout>(()=>({id,day:workout?.day??day,name,sets}))
  if(onDraft && workout && !sameDraft(asDraft(workout),echo)){
    const next=asDraft(workout)
    setEcho(next)
    setName(next.name)
    setSets(next.sets)
    setEpoch(value=>value+1)
    setSavedSet(undefined)
    latest.current={name:next.name,sets:next.sets}
  }
  const publish=(nextName:string,nextSets:DraftSet[])=>{
    const next={id,day:workout?.day??day,name:nextName,sets:nextSets}
    latest.current={name:nextName,sets:nextSets}
    setEcho(next)
    setName(nextName)
    setSets(nextSets)
    return onDraft?.(next)
  }
  const changeSet=(setId:string,patch:Partial<DraftSet>)=>{
    if (savedSet === setId) setSavedSet(undefined)
    const current=latest.current
    return publish(current.name,current.sets.map(item=>item.id===setId
      ? {...item,...patch, ...(onDraft && patch.done === undefined ? { done: false } : {})} : item))
  }
  const acknowledgeSet = (setId: string) => {
    setSavedSet(setId)
    startRest()
    if (typeof navigator.vibrate === 'function' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigator.vibrate(10)
    }
  }
  const workoutDay = workout?.day ?? day
  const records = useMemo(
    // Drafts preview PRs against finished history; the draft itself is never in history.
    () => detailed ? personalRecords({ id, day: workoutDay, sets }, history) : undefined,
    [detailed, id, workoutDay, sets, history, onDraft],
  )
  const nextSet = onDraft ? sets.find(set => !set.done) : undefined
  return <form className="workout-logger" noValidate={Boolean(onFinish)} onInvalid={event => {
    const field = event.target as HTMLInputElement
    setError(field.validationMessage)
  }} onChange={() => { if (error) setError('') }} onSubmit={event=>{
    event.preventDefault()
    if (onFinish) {
      onFinish(id)
      return
    }
    const result = validateFinishedWorkout({ id, day: workout?.day ?? day, ...latest.current })
    if ('error' in result) {
      setError(result.error)
      return
    }
    setError('')
    onSave?.(result.workout)
  }}>
    <label>Workout name<input name="name" value={name} onChange={event=>publish(event.target.value,latest.current.sets)} maxLength={100} required/></label>
    {onDraft && <div className="logger-rest">
      <span><Icon name="activity" size={17} /> Rest timer</span>
      <strong role="timer" aria-label="Rest remaining">{rest ? `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}` : '1:30'}</strong>
      {rest ? <button className="secondary" type="button" onClick={() => { setRestEnd(0); setRest(0) }}>Skip rest</button>
        : <button className="secondary" type="button" onClick={startRest}>Start rest</button>}
    </div>}
    {onDraft && !detailed && <p className="form-note">Tap Done after each set. Finish workout adds it to history.</p>}
    {sets.map((set,index)=>{
      const open=focusedSet===set.id
      const ideas=open?suggestExercises(set.exercise):[]
      const exercise = exerciseByName(set.exercise)
      const ready = validDraftSet(set)
      const setState = set.done ? 'done' : set === nextSet ? 'current' : 'open'
      return <fieldset
        key={set.id+'-'+epoch}
        className={ready ? "workout-set set-ready" : "workout-set"}
        data-set-state={onDraft ? setState : undefined}
      >
      <legend className="visually-hidden">Set {index+1}</legend>
      {onDraft && <span className="visually-hidden" role="status">{savedSet === set.id ? 'Set saved' : ''}</span>}
      {savedSet === set.id && <span className="set-saved-wash" aria-hidden="true" />}
      <div className="logger-exercise" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedSet(null)
      }}>
        {exercise && <MuscleDiagram compact primary={exercise.primary} secondary={exercise.secondary} frontDelts={exercise.name === 'Dumbbell bench press'} />}
        <label>Exercise
          <input name={set.id + '-exercise'} value={set.exercise} onFocus={() => setFocusedSet(set.id)}
            onChange={event => {
              setFocusedSet(set.id)
              changeSet(set.id, { exercise: event.target.value })
            }} maxLength={100} required />
        </label>
        {open && <div className="suggestion-list" role="group" aria-label="Exercise suggestions">
          {ideas.length ? ideas.map(item => (
            <button type="button" key={item.name} onClick={event => {
              event.currentTarget.closest('fieldset')?.querySelector('input')?.focus()
              changeSet(set.id, { exercise: item.name })
              setFocusedSet(null)
            }}>
              <span>{item.name}</span><small>{equipmentLabels[item.equipment]}</small>
            </button>
          )) : <p className="form-note" role="status">No library match. You can still log this name.</p>}
        </div>}
      </div>
      <div className="logger-columns">
        <span className="set-index" aria-hidden="true">{index + 1}</span>
        <label>Weight (lb)<input name={set.id+'-weight'} type="number" inputMode="decimal" min="0" max="10000" step=".01" defaultValue={set.weight??''} onChange={event=>changeSet(set.id,{weight:weightValue(event.target.value)})} required/></label>
        <label>Reps<input name={set.id+'-reps'} type="number" inputMode="numeric" min="1" max="1000" defaultValue={set.reps||undefined} onChange={event=>changeSet(set.id,{reps:amount(event.target.value)})} required/></label>
        {onDraft && (
          <button type="button" className="text-button set-done" disabled={!ready || set.done} aria-label={set.done ? `Set ${index + 1} done` : `Mark set ${index + 1} done`}
            onClick={event => {
              if (event.currentTarget.closest('fieldset')?.querySelector('input:invalid')) return
              const saved = changeSet(set.id, { done: true })
              if (saved?.sets.some(item => item.id === set.id && item.done)) acknowledgeSet(set.id)
            }}>{set.done ? (
              <span className={savedSet === set.id ? 'set-completed-mark set-saved-check' : 'set-completed-mark'} aria-hidden="true">
                <Icon name="check" size={21} />
              </span>
            ) : 'Done'}</button>
        )}
      </div>
      {detailed && <div className="logger-details">
        <label>Reps left (RIR)
          <input name={set.id + '-rir'} type="number" inputMode="numeric" min="0" step="1"
            defaultValue={parseRir(String(set.rir ?? ''))}
            onChange={event => changeSet(set.id, { rir: parseRir(event.target.value) })} />
        </label>
        <label>Tempo
          <input name={set.id + '-tempo'} placeholder="3-1-1-0" maxLength={7} pattern="[0-9]-[0-9]-[0-9]-[0-9]"
            defaultValue={set.tempo}
            onChange={event => changeSet(set.id, { tempo: validTempo(event.target.value) ? event.target.value : undefined })} />
        </label>
        <small className="form-note">Optional. Tempo is lowering, pause, lifting, pause in seconds.</small>
        {records?.has(set.id) && <abbr className="pr-tag" title={prHint}>PR</abbr>}
      </div>}
      {sets.length>1 && <button type="button" className="text-button" onClick={() => {
        if (savedSet === set.id) setSavedSet(undefined)
        publish(latest.current.name, latest.current.sets.filter(item => item.id !== set.id))
      }}>Remove set {index+1}</button>}
    </fieldset>})}
    <button type="button" className="secondary" onClick={()=>publish(latest.current.name,[...latest.current.sets,defaultSet()])}><Icon name="plus" size={17}/>Add set</button>
    {error&&<p className="error" role="alert">{error}</p>}
    <button type="submit" className="primary">{onFinish ? 'Finish workout' : 'Save workout changes'}</button>
    {onDiscard&&<button type="button" className="secondary danger" onClick={onDiscard}>Discard Workout</button>}
  </form>
}

export function GoalForm({goals,demo,hydration,onSave}:{
  goals:Goals; demo:boolean; hydration:HydrationSummary; onSave:(goals:Goals, waterTargetMl?:number)=>void
}) {
  const keys=(Object.keys(goalLabels) as (keyof typeof goalLabels)[]).filter(key=>demo||!nutrients.includes(key as typeof nutrients[number]))
  const [{ unit, estimated, targetMl }] = useState(() => hydration)
  const [initialWater] = useState(() => targetMl ? Number(fromWaterMl(targetMl, unit).toFixed(4)) : undefined)
  return <form onSubmit={event=>{
    const form=submit(event)
    const water=numberValue(form,'water-target')
    const waterTargetMl=water===initialWater?undefined:toWaterMl(water??0,unit)
    onSave({...goals,...Object.fromEntries(keys.map(key=>[key,numberValue(form,key)??0]))},waterTargetMl)
  }}>
    <p className="form-note">Leave a field blank to clear its goal.</p>
    <div className="form-grid">{keys.map(key=><label key={key}>{goalLabels[key]}<input name={key} type="number" min="0" max={key==='sleep'?24:key==='steps'?1000000:25000} step={key==='steps'?1:.01} inputMode={key==='steps'?'numeric':'decimal'} defaultValue={goals[key]||undefined}/></label>)}</div>
    <label>Water goal ({unit === 'oz' ? 'fl oz' : 'mL'})
      <input name="water-target" type="number" inputMode="decimal" min="0" max={fromWaterMl(100_000, unit)} step="any" defaultValue={initialWater}/>
    </label>
    {estimated && <p className="form-note">Estimated from body weight. Change this value to set your own water goal.</p>}
    <button className="primary" type="submit">Save Goals</button>
  </form>
}

export function ProfileForm({profile,onSave}:{profile:Profile;onSave:(profile:Profile)=>void}) {
  return <form onSubmit={event=>{const form=submit(event);onSave({...profile,name:stringValue(form,'name'),handle:stringValue(form,'handle'),bio:stringValue(form,'bio')})}}>
    <label>Name<input name="name" defaultValue={profile.name} maxLength={40}/></label>
    <label>Handle<input name="handle" defaultValue={profile.handle} maxLength={40}/></label>
    <label>About<input name="bio" defaultValue={profile.bio} maxLength={120}/></label>
    <button className="primary" type="submit">Save Profile</button>
  </form>
}
export function LogForm({kind,value,onSave,onClear}:{kind:'steps'|'sleep';value?:number;onSave:(value:number)=>void;onClear:()=>void}) {
  const max={steps:1000000,sleep:24}
  return <form onSubmit={event=>{const form=submit(event);const amount=numberValue(form,'quantity');if(amount!==undefined)onSave(amount)}}>
    <label>{goalLabels[kind]}<input name="quantity" type="number" inputMode={kind==='steps'?'numeric':'decimal'} min="0" max={max[kind]} step={kind==='steps'?1:.01} defaultValue={value} required/></label>
    <button className="primary" type="submit">Save Entry</button>
    {value!==undefined&&<button type="button" className="secondary danger" onClick={onClear}>Delete Entry</button>}
  </form>
}

export function Confirm({text,onConfirm,cancel,confirmLabel='Delete'}:{text:string;onConfirm:()=>void;cancel:()=>void;confirmLabel?:string}) {
  return <div className="confirm"><p>{text}</p><button className="secondary" onClick={cancel}>Cancel</button><button className="primary danger" onClick={onConfirm}>{confirmLabel}</button></div>
}

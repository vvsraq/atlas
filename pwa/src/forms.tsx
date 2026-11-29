import { parseRir, personalRecords, prHint } from './workoutRecords'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { nutrients, uid, type Goals, type Meal, type Profile, type Workout } from './data'
import { equipmentLabels } from './exercises/catalog'
import { suggestExercises } from './exercises/query'
import { Icon } from './scene'
import { sameDraft, validDraftSet, validateFinishedWorkout, type DraftSet, type DraftWorkout } from './session'

export function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const element=dialog.current
    element?.showModal()
    return ()=>element?.close()
  },[])
  return <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}}>
    <div className="sheet-body"><header><h2 id="sheet-title">{title}</h2><button aria-label="Close" className="icon-button" onClick={close}><Icon name="x" size={19}/></button></header>{children}</div>
  </dialog>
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
export const goalLabels={...nutrientLabels,steps:'Steps',sleep:'Sleep (hours)',water:'Hydration (gal)'}
export function MealForm({day,meal,onSave}:{day:string;meal?:Meal;onSave:(meal:Meal)=>void}) {
  const [error,setError]=useState('')
  const [id]=useState(()=>meal?.id??uid())
  return <form onSubmit={event=>{
    const form=submit(event)
    const name=stringValue(form,'name')
    if(!name){setError('Enter a meal name.');return}
    const values=Object.fromEntries(nutrients.map(key=>[key,numberValue(form,key)]))
    onSave({id,day:meal?.day??day,name,photo:meal?.photo,...values})
  }}>
    <label>Meal name<input name="name" defaultValue={meal?.name} placeholder="e.g. Chicken and rice" maxLength={100} required/></label>
    <p className="form-note">You can save a meal by name. Nutrition details are optional.</p>
    <div className="form-grid">{nutrients.map(key=><label key={key}>{nutrientLabels[key]}<input name={key} type="number" inputMode="decimal" min="0" max="25000" step=".01" defaultValue={meal?.[key]}/></label>)}</div>
    {error && <p className="error" role="alert"><span aria-hidden="true">⚠ </span>Error: {error}</p>}
    <button className="primary" type="submit">Save Meal</button>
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
    {onDraft && <p className="form-note">Tap Done to complete a set in this draft. Finish workout adds it to history.</p>}
    {sets.map((set,index)=>{
      const open=focusedSet===set.id
      const ideas=open?suggestExercises(set.exercise):[]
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
      <div onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedSet(null)
      }}>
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
        <small className="form-note">Optional. Leave blank if unrecorded.</small>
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

export function GoalForm({goals,demo,onSave}:{goals:Goals;demo:boolean;onSave:(goals:Goals)=>void}) {
  const keys=(Object.keys(goalLabels) as (keyof Goals)[]).filter(key=>demo||!nutrients.includes(key as typeof nutrients[number]))
  return <form onSubmit={event=>{const form=submit(event);onSave({...goals,...Object.fromEntries(keys.map(key=>[key,numberValue(form,key)??0]))})}}>
    <p className="form-note">Leave a field blank to clear its goal.</p>
    <div className="form-grid">{keys.map(key=><label key={key}>{goalLabels[key]}<input name={key} type="number" min="0" max={key==='sleep'?24:key==='water'?10:key==='steps'?1000000:25000} step={key==='steps'?1:.01} inputMode={key==='steps'?'numeric':'decimal'} defaultValue={goals[key]||undefined}/></label>)}</div>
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
export function LogForm({kind,value,onSave,onClear}:{kind:'steps'|'sleep'|'water';value?:number;onSave:(value:number)=>void;onClear:()=>void}) {
  const max={steps:1000000,sleep:24,water:10}
  return <form onSubmit={event=>{const form=submit(event);const amount=numberValue(form,'quantity');if(amount!==undefined)onSave(amount)}}>
    <label>{goalLabels[kind]}<input name="quantity" type="number" inputMode={kind==='steps'?'numeric':'decimal'} min="0" max={max[kind]} step={kind==='steps'?1:.01} defaultValue={value} required/></label>
    <button className="primary" type="submit">Save Entry</button>
    {value!==undefined&&<button type="button" className="secondary danger" onClick={onClear}>Delete Entry</button>}
  </form>
}

export function Confirm({text,onConfirm,cancel,confirmLabel='Delete'}:{text:string;onConfirm:()=>void;cancel:()=>void;confirmLabel?:string}) {
  return <div className="confirm"><p>{text}</p><button className="secondary" onClick={cancel}>Cancel</button><button className="primary danger" onClick={onConfirm}>{confirmLabel}</button></div>
}

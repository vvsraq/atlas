import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { nutrients, uid, type Goals, type Meal, type Profile, type SetRecord, type Workout } from './data'
import { Icon } from './scene'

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
    {error&&<p className="error" role="alert">{error}</p>}
    <button className="primary" type="submit">Save Meal</button>
  </form>
}

const defaultSet=(exercise=''):SetRecord=>({id:uid(),exercise,reps:0,weight:0})
const amount=(value:string)=>{
  if(value.trim()==='')return 0
  const parsed=Number(value)
  return Number.isFinite(parsed)&&parsed>=0?parsed:0
}
export function WorkoutForm({day,workout,demo,onSave,onDraft,onDiscard}:{
  day:string;workout?:Workout;demo:boolean;onSave:(workout:Workout)=>void;onDraft?:(workout:Workout)=>void;onDiscard?:()=>void
}) {
  const [sets,setSets]=useState(()=>workout?.sets??[defaultSet(demo?'Lat pulldown':'')])
  const [name,setName]=useState(workout?.name??(demo?'Torso':''))
  const [error,setError]=useState('')
  const [id]=useState(()=>workout?.id??uid())
  const latest=useRef({name,sets})
  const publish=(nextName:string,nextSets:SetRecord[])=>{
    latest.current={name:nextName,sets:nextSets}
    setName(nextName)
    setSets(nextSets)
    onDraft?.({id,day:workout?.day??day,name:nextName,sets:nextSets})
  }
  const changeSet=(setId:string,patch:Partial<SetRecord>)=>{
    const current=latest.current
    publish(current.name,current.sets.map(item=>item.id===setId?{...item,...patch}:item))
  }
  return <form onSubmit={event=>{
    event.preventDefault()
    const current=latest.current
    const title=current.name.trim()
    const records=current.sets.map(set=>({...set,exercise:set.exercise.trim()}))
    if(!title||records.some(set=>!set.exercise)){setError('Enter a workout name and an exercise for every set.');return}
    if(records.some(set=>!Number.isInteger(set.reps)||set.reps<1||!Number.isFinite(set.weight)||set.weight<0)){setError('Enter reps and weight for every set.');return}
    onSave({id,day:workout?.day??day,name:title,sets:records})
  }}>
    <label>Workout name<input name="name" value={name} onChange={event=>publish(event.target.value,latest.current.sets)} maxLength={100} required/></label>
    {onDraft&&<p className="form-note">Closing Atlas keeps this workout on this device until you save or discard it.</p>}
    {sets.map((set,index)=><fieldset key={set.id}>
      <legend>Set {index+1}</legend>
      <label>Exercise<input name={set.id+'-exercise'} defaultValue={set.exercise} onChange={event=>changeSet(set.id,{exercise:event.target.value})} maxLength={100} required/></label>
      <div className="form-grid">
        <label>Reps<input name={set.id+'-reps'} type="number" inputMode="numeric" min="1" max="1000" defaultValue={set.reps||undefined} onChange={event=>changeSet(set.id,{reps:amount(event.target.value)})} required/></label>
        <label>Weight (lb)<input name={set.id+'-weight'} type="number" inputMode="decimal" min="0" max="10000" step=".01" defaultValue={set.weight} onChange={event=>changeSet(set.id,{weight:amount(event.target.value)})} required/></label>
      </div>
      {sets.length>1 && <button type="button" className="text-button" onClick={()=>publish(latest.current.name,latest.current.sets.filter(item=>item.id!==set.id))}>Remove set {index+1}</button>}
    </fieldset>)}
    <button type="button" className="secondary" onClick={()=>publish(latest.current.name,[...latest.current.sets,defaultSet()])}><Icon name="plus" size={17}/>Add Set</button>
    {error&&<p className="error" role="alert">{error}</p>}
    <button type="submit" className="primary">Save Workout</button>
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

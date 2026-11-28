import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Alfred } from './alfred'
import { NutritionLearn } from './NutritionLearn'
import { nutritionTopicReturnHref } from './nutrition/topics'
import { Training } from './Training'
import { trainingReturnHref } from './training/reference'
import { Anatomy } from './Anatomy'
import { actionHref, anatomyReturnHref } from './anatomy/reference'
import { muscleLabels, type Muscle } from './exercises/types'
import { ExerciseLibrary } from './ExerciseLibrary'
import { JointActionCoverage, JointActionSets } from './JointActionCoverage'
import { getJointActionCoverage, jointActionLabels, type JointAction } from './jointActions'
import { JournalBackup } from './JournalBackup'
import {
  dateKey, demoDay, demoGoals, demoProfile, formatDate, formatNumber as fmt, loadState, mealTotals,
  removeEntry, saveEntry, storageKey, summarize, uid, type Chat, type DayLog, type Journal,
  type Meal, type State, type Workout,
} from './data'
import { Confirm, GoalForm, goalLabels, LogForm, MealForm, ProfileForm, Sheet, WorkoutForm } from './forms'
import { Icon, Row, SectionTitle, type Glyph } from './scene'
import { activeSession, emptySessions, loadSessions, loggedSets, mergeDraft, mergeSavedWorkout, putSession, saveSessions, sessionKey, validateFinishedWorkout, type DraftWorkout, type Sessions } from './session'
import { Calories, Home, Nutrition, Profile, Steps } from './screens'

const tabs = [{route:'',label:'Home',icon:'home'},{route:'workouts',label:'Workouts',icon:'workouts'},{route:'nutrition',label:'Nutrition',icon:'nutrition'},{route:'progress',label:'Progress',icon:'progress'},{route:'alfred',label:'Alfred',icon:'alfred'}] as const
const known=new Set(['','nutrition','steps','calories','profile','alfred','workouts','progress','library','anatomy','training'])
const getRoute=()=>{
  const hash=window.location.hash.replace(/^#\/?/,'')
  const screen=hash.split(/[/?]/)[0]
  if(screen==='library'||screen==='anatomy'||screen==='training')return hash
  if (/^nutrition\/learn(?:[/?]|$)/.test(hash)) return hash
  return screen==='home'?'':screen
}
const link=(route:string)=>'#/'+route
const build=import.meta.env.VITE_BUILD_ID || 'local'
type Modal={kind:string; movement?:JointAction; meal?:Meal; workout?:Workout; title?:string; message?:string; logKey?:keyof DayLog; resumed?:boolean}

export function App() {
  const [state,setState]=useState(()=>loadState(localStorage))
  const [sessions,setSessions]=useState(()=>loadSessions(localStorage))
  const sessionBase=useRef(loadSessions(localStorage))
  const [route,setRoute]=useState(getRoute)
  const [today, setToday] = useState(dateKey)
  const [pickedDay, setPickedDay] = useState<string>()
  const day = pickedDay ?? (state.demo ? demoDay : today)
  const [modal,setModal]=useState<Modal|undefined>(()=>activeSession(loadSessions(localStorage),loadState(localStorage).demo)?{kind:'session',resumed:true}:undefined)
  const [prompt,setPrompt]=useState('')
  const [chatId,setChatId]=useState('')
  const sending=useRef(false)
  const [notice,setNotice]=useState('')
  const [storageError,setStorageError]=useState('')
  const journal=state.demo?state.sample:state.personal
  const goals=state.demo?state.sampleGoals??demoGoals:state.goals
  const person=state.demo?state.sampleProfile??demoProfile:state.profile
  const meals=journal.meals.filter(meal=>meal.day===day)
  const totals=mealTotals(meals)
  const log=journal.days[day]??{}
  const [path, search] = route.split('?')
  const params = new URLSearchParams(search)
  const [screen, section = '', entry = '', ...remainder] = path.split('/')
  const extraPath = remainder.some(Boolean) || (screen === 'library' && Boolean(entry))
  const current = known.has(screen) && !extraPath ? screen : 'missing'
  const learning = current === 'nutrition' && section === 'learn'
  const trainingBack = trainingReturnHref(params.get('from'))
  const groupParam = params.get('group') ?? ''
  const anatomyGroup = Object.hasOwn(muscleLabels, groupParam) ? groupParam as Muscle : ''
  const mainRef = useRef<HTMLElement>(null)
  const previousRoute = useRef(route)
  useEffect(() => {
    const from = previousRoute.current
    previousRoute.current = route
    const returnToNutrition = current === 'nutrition' && from.startsWith('nutrition/learn')
    if (from !== route && (learning || returnToNutrition || ['anatomy', 'library', 'training', 'workouts'].includes(current))) {
      mainRef.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    }
  }, [current, learning, route])

  const dashboard={day,setDay:setPickedDay,totals,goals,log,demo:state.demo}
  const active=current==='steps'||current==='calories'?'':(current==='library'||current==='anatomy'||current==='training')?'workouts':current
  const action=(kind:string)=>{
    if(kind==='workout'){startOrResume();return}
    setModal({kind})
  }
  const close=()=>setModal(undefined)
  const info=(title:string,message:string)=>setModal({kind:'info',title,message})

  useEffect(()=>{
    const changed=()=>{setRoute(getRoute());setModal(undefined);window.scrollTo(0,0)}
    window.addEventListener('hashchange',changed)
    const updateJournal=(event:StorageEvent)=>{
      if(event.key===sessionKey){setSessions(loadSessions(localStorage));return}
      if(event.key!==storageKey)return
      const updated=loadState(localStorage)
      if(updated.demo!==state.demo){
        setPickedDay(undefined)
        setToday(dateKey())
        setModal(undefined)
        setChatId('')
        setPrompt('')
      }
      setState(updated)
    }
    window.addEventListener('storage',updateJournal)
    return ()=>{
      window.removeEventListener('hashchange',changed)
      window.removeEventListener('storage',updateJournal)
    }
  },[state.demo])
  useEffect(() => {
    const refreshToday = () => setToday(dateKey())
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshToday()
    }

    window.addEventListener('focus', refreshToday)
    window.addEventListener('pageshow', refreshToday)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('focus', refreshToday)
      window.removeEventListener('pageshow', refreshToday)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])
  useEffect(()=>{
    const viewport=window.visualViewport
    if(!viewport)return
    const resize=()=>{
      const inset=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)
      document.documentElement.style.setProperty('--keyboard',inset+'px')
      document.documentElement.dataset.keyboard=String(inset>100)
    }
    viewport.addEventListener('resize',resize)
    viewport.addEventListener('scroll',resize)
    return ()=>{
      viewport.removeEventListener('resize',resize)
      viewport.removeEventListener('scroll',resize)
    }
  },[])
  useEffect(()=>{
    if(!notice)return
    const timer=window.setTimeout(()=>setNotice(''),2200)
    return ()=>window.clearTimeout(timer)
  },[notice])

  function go(next:string) {
    close()
    if(next==='alfred')setChatId('')
    if(getRoute()!==next)window.location.hash=link(next)
  }
  async function persist(edit:(latest:State)=>State|undefined,message?:string,signal?:AbortSignal) {
    const update=()=>{
      if(signal?.aborted)return false
      const next=edit(loadState(localStorage))
      if(!next)return false
      localStorage.setItem(storageKey,JSON.stringify(next))
      setState(next)
      setStorageError('')
      if(message)setNotice(message)
      return true
    }
    try {
      return navigator.locks ? await navigator.locks.request(storageKey,update) : update()
    } catch {
      setStorageError('Atlas.OS could not save to this browser. Free some storage and try again.')
      return false
    }
  }
  async function restoreBackup(backup: State, signal: AbortSignal) {
    setNotice('')
    if (!await persist(() => backup, undefined, signal)) return false

    setPickedDay(undefined)
    setToday(dateKey())
    setChatId('')
    setPrompt('')
    if (!writeSessions(emptySessions())) {
      setStorageError('The journal was restored. Atlas.OS could not clear workouts in progress. Free some storage and retry.')
      return false
    }

    setNotice('Backup restored')
    close()
    return true
  }
  function writeSessions(next:Sessions) {
    try {
      saveSessions(localStorage,next)
      sessionBase.current=next
      setSessions(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('Atlas.OS could not save to this browser. Free some storage and try again.')
      return false
    }
  }
  function writeSession(demo:boolean,workout:DraftWorkout|null) {
    try {
      const storedFile=loadSessions(localStorage)
      const stored=activeSession(storedFile,demo)
      const base=activeSession(sessionBase.current,demo)
      const nextWorkout=workout?mergeDraft(base,workout,stored):null
      const next=putSession(storedFile,demo,nextWorkout)
      saveSessions(localStorage,next)
      sessionBase.current=putSession(sessionBase.current,demo,nextWorkout)
      setSessions(next)
      setStorageError('')
      return nextWorkout
    } catch {
      setStorageError('Atlas.OS could not save to this browser. Free some storage and try again.')
      return undefined
    }
  }
  function startOrResume() {
    const currentDay = dateKey()
    setToday(currentDay)
    if (activeSession(sessions, state.demo)) {
      setModal({ kind: 'session', resumed: true })
      return
    }

    const draft: DraftWorkout = {
      id: uid(),
      day: pickedDay ?? (state.demo ? demoDay : currentDay),
      name: state.demo ? 'Torso' : '',
      sets: [{ id: uid(), exercise: state.demo ? 'Lat pulldown' : '', reps: 0, weight: 0 }],
    }
    if (writeSession(state.demo, draft)) setModal({ kind: 'session' })
  }
  async function finishSession(entry: DraftWorkout) {
    const demo = state.demo
    const key = demo ? 'sample' : 'personal'
    const saved = await persist(latest => {
      const merged = writeSession(demo, entry)
      if (!merged) return
      const result = validateFinishedWorkout(merged)
      if ('error' in result) {
        setStorageError(result.error)
        return
      }

      const journal = latest[key]
      return {
        ...latest,
        [key]: { ...journal, workouts: saveEntry(journal.workouts, result.workout) },
      }
    }, 'Workout saved')
    if (!saved) return

    writeSession(demo, null)
    go('workouts')
  }
  async function editSavedWorkout(base: Workout, entry: Workout) {
    const key = state.demo ? 'sample' : 'personal'
    const saved = await persist(latest => {
      const journal = latest[key]
      const stored = journal.workouts.find(item => item.id === base.id)
      if (!stored) {
        setStorageError('This workout was removed in another tab.')
        return
      }

      const merged = mergeSavedWorkout(base, entry, stored)
      if (!merged.sets.length) {
        setStorageError('The combined edits would leave this workout without any sets. Reopen it and try again.')
        return
      }

      return {
        ...latest,
        [key]: { ...journal, workouts: saveEntry(journal.workouts, merged) },
      }
    }, 'Workout saved')
    if (saved) go('workouts')
  }
  function saveJournal(change:(latest:Journal)=>Partial<Journal>,message?:string) {
    const key=state.demo?'sample':'personal'
    return persist(latest=>({...latest,[key]:{...latest[key],...change(latest[key])}}),message)
  }
  function saveLog(key:keyof DayLog,value?:number) {
    return saveJournal(latest=>{
      const days={...latest.days}
      const changed={...days[day]}
      if(value===undefined)delete changed[key]
      else changed[key]=value
      if(Object.keys(changed).length)days[day]=changed
      else delete days[day]
      return {days}
    },value===undefined?'Entry deleted':'Entry saved')
  }
  async function switchMode() {
    const demo=!state.demo
    if(await persist(latest=>({...latest,demo}))){
      setPickedDay(undefined)
      setToday(dateKey())
      setChatId('')
      setPrompt('')
      close()
    }
  }
  function saveProfile(next:typeof person) {
    return persist(latest=>({...latest,[state.demo?'sampleProfile':'profile']:next}),'Profile saved')
  }
  function onPhoto(file:File) {
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>280000){
      info('Profile photo','Choose a PNG, JPEG, or WebP under 280 KB.')
      return
    }
    const reader=new FileReader()
    reader.onload=()=>{if(typeof reader.result==='string')saveProfile({...person,photo:reader.result})}
    reader.onerror=()=>info('Profile photo','The selected photo could not be read.')
    reader.readAsDataURL(file)
  }
  async function send() {
    const text=prompt.trim()
    if(!text||sending.current)return
    sending.current=true
    const chat:Chat={id:uid(),prompt:text,response:summarize(journal,day,text),time:'Today, '+new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
    try {
      if(await saveJournal(latest=>({chats:[chat,...latest.chats]}))){
        setPrompt('')
        setChatId(chat.id)
        if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
        window.scrollTo(0,0)
      }
    } finally {
      sending.current=false
    }
  }
  const openMeal=(meal:Meal)=>setModal({kind:'meal-detail',meal})
  const openWorkout=(workout:Workout)=>setModal({kind:'workout-detail',workout})
  const workoutHistory=[...journal.workouts].reverse().sort((a,b)=>b.day.localeCompare(a.day))
  const coverage = current === 'progress' ? getJointActionCoverage(workoutHistory, day) : undefined
  const openSession=activeSession(sessions,state.demo)
  const sessionCard=openSession?{name:openSession.name,logged:loggedSets(openSession).length}:null

  function renderModal():{title:string;content:ReactNode}|undefined {
    if(!modal)return
    const {kind,meal,workout,logKey}=modal
    switch(kind) {
      case 'info': return {title:modal.title!,content:<p className="sheet-copy">{modal.message}</p>}
      case 'mode': return {title:state.demo?'Demo data':'My journal',content:<><p className="sheet-copy">{state.demo?'You are browsing sample data. Entries saved in this mode stay in the demo journal. Switch to My Journal for your own entries.':'Your entries are stored in this browser on this device. The demo has its own sample journal.'}</p><button className="primary" onClick={switchMode}>{state.demo?'Open My Journal':'Open Demo'}</button></>}
      case 'meals': return {title:'Meals',content:<><p className="sheet-copy">{formatDate(day)}</p><button className="primary" onClick={()=>action('meal')}><Icon name="plus" size={17}/>Log Meal</button><div className="sheet-list">{meals.length?meals.map(item=><Row key={item.id} icon="nutrition" label={item.name} arrow onClick={()=>openMeal(item)}/>):<p>No meals logged for this day.</p>}</div></>}
      case 'meal': return {title:meal?'Edit Meal':'Log Meal',content:<MealForm day={day} meal={meal} onSave={async entry=>{if(await saveJournal(latest=>({meals:saveEntry(latest.meals,entry)}),'Meal saved'))close()}}/>}
      case 'meal-detail': return {title:meal!.name,content:<><p className="sheet-copy">{formatDate(meal!.day)}</p><div className="sheet-list">{(['calories','protein','carbs','fat'] as const).filter(key=>meal![key]!==undefined).map(key=><Row key={key} icon={key} label={goalLabels[key]} end={fmt(meal![key]!)}/>)}</div><button className="primary" onClick={()=>setModal({kind:'meal',meal})}>Edit Meal</button><button className="secondary danger" onClick={()=>setModal({kind:'delete-meal',meal})}>Delete Meal</button></>}
      case 'delete-meal': return {title:'Delete meal?',content:<Confirm text={'Remove '+meal!.name+' from this day’s meals?'} cancel={()=>openMeal(meal!)} onConfirm={async ()=>{if(await saveJournal(latest=>({meals:removeEntry(latest.meals,meal!.id)}),'Meal deleted'))close()}}/>}
      case 'totals': return {title:'Nutrition Totals',content:<><p className="sheet-copy">{formatDate(day)}</p><div className="sheet-list">{(['calories','protein','carbs','fat'] as const).map(key=><Row key={key} icon={key} label={goalLabels[key]} end={fmt(totals[key])}/>)}</div></>}
      case 'session': {
        const draft=activeSession(sessions,state.demo)
        if(!draft)return
        return {title:modal.resumed?'Resume Workout':'Start Workout',content:<><p className="sheet-copy">{formatDate(draft.day)}</p><WorkoutForm day={draft.day} demo={state.demo} workout={draft} onDraft={next=>{writeSession(state.demo,next)}} onDiscard={()=>setModal({kind:'discard-session'})} onSave={entry=>{void finishSession(entry)}}/></>}
      }
      case 'discard-session': return {title:'Discard workout?',content:<Confirm text="Remove this workout in progress? Logged sets will not be added to history." confirmLabel="Discard" cancel={()=>setModal({kind:'session',resumed:true})} onConfirm={()=>{writeSession(state.demo,null);close();setNotice('Workout discarded')}}/>}
      case 'workout': {
        if (!workout) return
        return {
          title: 'Edit Workout',
          content: (
            <WorkoutForm
              day={workout.day}
              demo={state.demo}
              workout={workout}
              onSave={entry => editSavedWorkout(workout, entry)}
            />
          ),
        }
      }
      case 'joint-action': {
        const movement = modal.movement!
        const sets = coverage?.movements.find(([action]) => action === movement)?.[1] ?? []
        return {
          title: jointActionLabels[movement],
          content: (
            <>
              <a className="text-button" href={actionHref(movement)}>View in Anatomy</a>
              <JointActionSets sets={sets} />
            </>
          ),
        }
      }
      case 'workout-detail': return {title:workout!.name,content:<><p className="sheet-copy">{formatDate(workout!.day)}</p><div className="sheet-list">{workout!.sets.map(set=><Row key={set.id} icon="workouts" label={set.exercise} end={`${set.reps} reps · ${fmt(set.weight)} lb`}/>)}</div><button className="primary" onClick={()=>setModal({kind:'workout',workout})}>Edit Workout</button><button className="secondary danger" onClick={()=>setModal({kind:'delete-workout',workout})}>Delete Workout</button></>}
      case 'delete-workout': return {title:'Delete workout?',content:<Confirm text={'Remove '+workout!.name+' from workout history?'} cancel={()=>openWorkout(workout!)} onConfirm={async ()=>{if(await saveJournal(latest=>({workouts:removeEntry(latest.workouts,workout!.id)}),'Workout deleted'))close()}}/>}
      case 'steps': case 'sleep': case 'water': return {title:'Log '+({steps:'Steps',sleep:'Sleep',water:'Hydration'}[kind]),content:<><p className="sheet-copy">{formatDate(day)}</p><LogForm kind={kind} value={log[kind]} onSave={async value=>{if(await saveLog(kind,value))close()}} onClear={()=>setModal({kind:'delete-log',logKey:kind})}/></>}
      case 'delete-log': return {title:'Delete entry?',content:<Confirm text="Remove this entry for the selected date?" cancel={()=>action(logKey!)} onConfirm={async ()=>{if(await saveLog(logKey!))close()}}/>}
      case 'goals': return {title:'Edit Goals',content:<GoalForm goals={goals} demo={state.demo} onSave={async next=>{if(await persist(latest=>({...latest,[state.demo?'sampleGoals':'goals']:next}),'Goals saved'))close()}}/>}
      case 'profile': return {title:'Edit Profile',content:<ProfileForm profile={person} onSave={async next=>{if(await saveProfile(next))close()}}/>}
      case 'notifications': return {title:'Notifications',content:<><p className="sheet-copy">You’re all caught up. This preview can save your preference on this device.</p><label className="checkbox"><input type="checkbox" checked={state.reminders} onChange={event=>{const reminders=event.target.checked;void persist(latest=>({...latest,reminders}))}}/>Save preference for workout reminders</label></>}
      case 'preferences': return {title:'Nutrition Preferences',content:<form onSubmit={async event=>{event.preventDefault();const value=String(new FormData(event.currentTarget).get('note')??'').trim();if(await persist(latest=>({...latest,preference:value}),'Preference saved'))close()}}><label>Meal notes<textarea name="note" defaultValue={state.preference} maxLength={300} placeholder="Add a note for yourself"/></label><button className="primary" type="submit">Save Preference</button></form>}
      case 'integrations': return {title:'Health Integrations',content:<p className="sheet-copy">No wearables are connected. Use Home to log steps, sleep and hydration manually.</p>}
      case 'privacy': return {
        title:'Privacy & Account',
        content:<>
          <p className="sheet-copy">Entries stay in this browser on this device. Alfred summaries run locally.</p>
          <JournalBackup readJournal={()=>loadState(localStorage)} onRestore={restoreBackup}/>
          <button className="secondary" onClick={()=>action('mode')}>{state.demo?'Open My Journal':'Open Demo'}</button>
          <small className="build-label">Build {build}</small>
        </>,
      }
      case 'chats': return {title:'Recent Chats',content:<div className="sheet-list">{journal.chats.length?journal.chats.map(chat=><Row key={chat.id} icon="chat" label={chat.prompt} description={chat.time} arrow onClick={()=>{setChatId(chat.id);close()}}/>):<p>No conversations yet.</p>}</div>}
    }
  }

  const sheet=renderModal()
  return <div className={'app '+(current==='alfred'?'alfred-shell':'')} data-route={current||'home'} data-build={build}>
    <header className="top"><a className="wordmark" href={link('')} aria-label="Atlas.OS Home">atlas.os</a><div>
      <button aria-label="Notifications" className="icon-button" onClick={()=>action('notifications')}><Icon name="bell" size={21}/></button>
      <a aria-label="Profile and settings" className="icon-button" href={link('profile')}><Icon name="settings" size={21}/></a>
    </div></header>
    <main ref={mainRef}>
      {current==='' && <Home {...dashboard} name={person.name} workoutDone={workoutHistory.some(item=>item.day===day)} session={sessionCard} go={go} action={action}/>}
      {current==='nutrition' && !learning && <Nutrition {...dashboard} meals={meals} go={go} openMeals={()=>action('meals')} openMeal={openMeal} openTotals={()=>action('totals')}/>}
      {current==='steps' && <Steps {...dashboard} go={go} action={action} info={info}/>}
      {current==='calories' && <Calories {...dashboard} go={go} info={info}/>}
      {current==='profile' && <Profile person={person} demo={state.demo} goals={goals} totals={totals} log={log} workoutCount={workoutHistory.length} onPhoto={onPhoto} action={action}/>}
      {current==='alfred' && <Alfred demo={state.demo} name={person.name} chats={journal.chats} prompt={prompt} setPrompt={setPrompt} chat={journal.chats.find(item=>item.id===chatId)} send={send} openChat={setChatId} back={()=>setChatId('')} history={()=>action('chats')} info={info}/>}
      {current==='workouts' && <div className="screen connecting"><div className="screen-heading"><p>{formatDate(day)}</p><h1 tabIndex={-1}>Workouts</h1></div>
        <section className="panel training"><div className="training-link"><span>{sessionCard?'In progress':state.demo?'Today’s Training':'Training'}</span><strong>{sessionCard?sessionCard.name.trim()||'Workout':state.demo?'Torso':'Start a Workout'}</strong><small>{sessionCard?sessionCard.logged?sessionCard.logged+' set'+(sessionCard.logged===1?'':'s')+' logged':'No sets logged yet':state.demo?'Back • Shoulders • Chest':'Record exercises and sets'}</small></div><button className={sessionCard?'start resume':'start'} onClick={()=>action('workout')}><Icon name="play" size={15}/>{sessionCard?'Resume Workout':'Start Workout'}</button></section>
        <section className="panel list">
          <Row icon="workouts" label="Exercise Library" arrow href="#/library"/>
          <Row icon="activity" label="Anatomy" arrow href="#/anatomy"/>
          <Row icon="workouts" label="Training" arrow href="#/training"/>
        </section>
        <section className="panel list"><SectionTitle title="Workout History"/>{workoutHistory.length?workoutHistory.map(workout=><Row key={workout.id} icon="workouts" label={workout.name} description={formatDate(workout.day)} end={workout.sets.length+' set'+(workout.sets.length===1?'':'s')} arrow onClick={()=>openWorkout(workout)}/>):<p className="empty">Your saved workouts will appear here.</p>}</section>
      </div>}
      {current==='progress' && <div className="screen connecting"><div className="screen-heading"><p>{formatDate(day)}</p><h1>Progress</h1></div>
        <section className="panel list"><SectionTitle title="Daily Summary"/>
          <Row icon="steps" label="Steps" end={log.steps===undefined?'—':fmt(log.steps)} arrow onClick={()=>go('steps')}/>
          <Row icon="nutrition" label="Meals logged" end={meals.length} arrow onClick={()=>go('nutrition')}/>
          <Row icon="workouts" label="Workouts saved" end={workoutHistory.filter(workout=>workout.day===day).length} arrow onClick={()=>go('workouts')}/>
          <Row icon="sleep" label="Sleep" end={log.sleep===undefined?'—':fmt(log.sleep)+' hr'} arrow onClick={()=>action('sleep')}/>
          <Row icon="water" label="Hydration" end={log.water===undefined?'—':fmt(log.water)+' gal'} arrow onClick={()=>action('water')}/>
        </section>
        {coverage && (
          <JointActionCoverage
            coverage={coverage}
            onOpen={movement => setModal({ kind: 'joint-action', movement })}
          />
        )}
        <section className="panel list"><SectionTitle title="Daily History"/>{[...new Set([...Object.keys(journal.days).filter(key=>Object.values(journal.days[key]).some(value=>value!==undefined)),...journal.meals.map(item=>item.day),...workoutHistory.map(item=>item.day)])].sort().reverse().map(key=><Row key={key} icon="calendar" label={formatDate(key)} end={key===day?'Selected':undefined} arrow onClick={()=>setPickedDay(key)}/>)}{!Object.keys(journal.days).length&&!journal.meals.length&&!workoutHistory.length&&<p className="empty">Log an entry to see it here.</p>}</section>
      </div>}
      {current==='library' && <ExerciseLibrary exercisePath={section} anatomyBack={anatomyReturnHref(params.get('from'))} trainingBack={trainingBack}/>}
      {current==='anatomy' && <Anatomy key={anatomyGroup} tab={section} id={entry} initialGroup={anatomyGroup} trainingBack={trainingBack}/>}
      <NutritionLearn active={learning} id={entry} />
      <Training
        active={current === 'training'}
        tab={section}
        id={entry}
        nutritionBack={current === 'training' && section === 'principles'
          ? nutritionTopicReturnHref(params.get('nutritionTopic'), entry)
          : undefined}
      />
      {current==='missing' && <div className="screen connecting"><h1>Page not found</h1><button className="start" onClick={()=>go('')}>Go Home</button></div>}
    </main>
    <footer className="mode-line"><button onClick={()=>action('mode')}>{state.demo?'Demo data':'My Journal · On this device'}</button>{current==='alfred'&&<span> · Local responses</span>}</footer>
    <nav className="bottom" aria-label="Main navigation">
      {tabs.map(tab=>{
        const item=tab.route==='alfred'&&current==='profile'?{route:'profile',label:'Profile',icon:'profile'} as const:tab
        const selected=active===item.route
        const variant:Glyph=selected&&['home','nutrition','alfred'].includes(item.icon)?item.icon+'Filled' as Glyph:item.icon
        return <a key={item.route} href={link(item.route)} aria-current={selected?'page':undefined} onClick={()=>{if(item.route==='alfred')setChatId('')}}><Icon name={variant} size={20}/><span>{item.label}</span></a>
      })}
    </nav>
    {notice && <div className="toast" role="status">{notice}</div>}
    {!sheet&&storageError&&<div className="toast error" role="alert">{storageError}</div>}
    {sheet && <Sheet key={modal!.kind} title={sheet.title} close={close}>{storageError&&<p className="error" role="alert">{storageError}</p>}{sheet.content}</Sheet>}
  </div>
}

import { InterfaceSettingsScreen, Onboarding } from './Onboarding'
import { hasEntries, hasExistingJournal, interfaceSettingsKey, loadInterfaceSettings, modes, nextPlannedWorkout, plannedWeek, themeChoice, type InterfaceSettings } from './interfaceSettings'
import { personalRecords, prHint } from './workoutRecords'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { Alfred } from './alfred'
import { BarcodeScanner } from './BarcodeScanner'
import { FoodPhoto } from './FoodPhoto'
import { CopyDiary } from './CopyDiary'
import { HydrationSettingsForm, WaterLog } from './Hydration'
import { SavedFoods } from './SavedFoods'
import { NutritionLearn } from './NutritionLearn'
import { nutritionTopicReturnHref } from './nutrition/topics'
import { Training } from './Training'
import { trainingReturnHref } from './training/reference'
import { Anatomy } from './Anatomy'
import { actionHref, anatomyReturnHref, libraryReturnHref } from './anatomy/reference'
import { muscleLabels, type Muscle } from './exercises/types'
import { ExerciseLibrary } from './ExerciseLibrary'
import { ProgressPanels } from './ProgressPanels'
import { JointActionCoverage, JointActionSets } from './JointActionCoverage'
import { getJointActionCoverage, jointActionLabels, type JointAction } from './jointActions'
import { JournalBackup } from './JournalBackup'
import {
  dateKey, demoDay, demoBody, demoGoals, demoProfile, formatDate, formatNumber as fmt, loadState, mealTotals,
  removeEntry, saveEntry, storageKey, summarize, uid, type Chat, type DayLog, type Journal,
  type Meal, type State, type Workout,
} from './data'
import { FoodDetail, mealValues } from './FoodDetail'
import { MacroTargetsForm } from './MacroTargets'
import { OneRepChart } from './OneRepChart'
import { sleepAverage, weekMinutes, weightOnOrBefore } from './homeStats'
import { recentMeals } from './nutrition/diary'
import { exercisesWithEstimates } from './training/oneRepMax'
import { Confirm, GoalForm, goalLabels, LogForm, MealForm, ProfileForm, Sheet, WorkoutForm } from './forms'
import { slotLabels, slotOf, type MealSlot } from './nutrition/diary'
import { microDefs } from './nutrition/micronutrients'
import { activeGoals, effectiveTargets } from './nutrition/targets'
import { hydrationSummary, waterLabel } from './nutrition/hydration'
import { BrandMark, Calendar, Icon, Row, SectionTitle } from './scene'
import { activeSession, emptySessions, loadSessions, incompleteSets, loggedSets, withoutIncompleteSets, mergeDraft, mergeSavedWorkout, putSession, saveSessions, sessionKey, validateFinishedWorkout, type DraftWorkout, type Sessions } from './session'
import { Calories, Home, Nutrition, Profile, Steps } from './screens'
import { BottomNav } from './BottomNav'
import { Friends } from './Friends'
import { tabForScreen, tabs } from './navigation'
import { appName } from './brand'

const known=new Set(['','nutrition','steps','calories','profile','alfred','workouts','progress','library','anatomy','training','settings','friends'])
const getRoute=()=>{
  const hash=window.location.hash.replace(/^#\/?/,'')
  const screen=hash.split(/[/?]/)[0]
  if(screen==='library'||screen==='anatomy'||screen==='training')return hash
  if (/^nutrition\/learn(?:[/?]|$)/.test(hash)) return hash
  return screen==='home'?'':screen
}
const link=(route:string)=>'#/'+route
const build=import.meta.env.VITE_BUILD_ID || 'local'
type LogKey = 'steps' | 'sleep'
type Modal={kind:string; day?:string; movement?:JointAction; meal?:Meal; slot?:MealSlot; workout?:Workout; title?:string; message?:string; logKey?:LogKey; resumed?:boolean; exercise?:string; sets?:string[]}

export function App() {
  const reducedMotion = useReducedMotion()
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    const sync = () => setCollapsed(window.scrollY > 96)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  const [state,setState]=useState(()=>loadState(localStorage))
  const [sessions,setSessions]=useState(()=>loadSessions(localStorage))
  const sessionBase=useRef(sessions)
  const [settings, setSettings] = useState(() => loadInterfaceSettings(localStorage))
  const [setup, setSetup] = useState<'first' | 'redo' | null>(() =>
    !settings.setupDone && !hasExistingJournal(state) && !sessions.personal && !sessions.sample ? 'first' : null)
  // Detailed affects presentation only. Theme independently follows the device or an explicit choice.
  const detailed = settings.mode === modes[1]
  const [route,setRoute]=useState(getRoute)
  const [today, setToday] = useState(dateKey)
  const [pickedDay, setPickedDay] = useState<string>()
  const day = pickedDay ?? (state.demo ? demoDay : today)
  const [modal,setModal]=useState<Modal|undefined>()
  const [prompt,setPrompt]=useState('')
  const [chatId,setChatId]=useState('')
  const sending=useRef(false)
  const finishing=useRef(false)
  const [notice,setNotice]=useState('')
  const [storageError,setStorageError]=useState('')
  const journal=state.demo?state.sample:state.personal
  const rawGoals=state.demo?state.sampleGoals??demoGoals:state.goals
  // 2.5: targets are the user's edits, then goals they set earlier, then estimates from their measurements.
  const targets=effectiveTargets(rawGoals,state.demo?undefined:state.targetOverrides,state.demo?undefined:state.macroPlan)
  const goals=activeGoals(rawGoals,targets)
  const person=state.demo?state.sampleProfile??demoProfile:state.profile
  const meals=journal.meals.filter(meal=>meal.day===day)
  const totals=mealTotals(meals)
  const log=journal.days[day]??{}
  const hydrationBody = state.demo ? demoBody : state.body
  const savedWaterGoal = state.demo ? state.sampleGoals?.water ?? 0 : rawGoals.water
  const hydration = hydrationSummary(log, savedWaterGoal, hydrationBody, journal.hydration)
  const [path, search] = route.split('?')
  const params = new URLSearchParams(search)
  const [screen, section = '', entry = '', ...remainder] = path.split('/')
  const extraPath = remainder.some(Boolean) || (screen === 'library' && Boolean(entry))
  const current = known.has(screen) && !extraPath ? screen : 'missing'
  const learning = current === 'nutrition' && section === 'learn'
  const libraryBack = libraryReturnHref(params.get('from'))
  const trainingBack = trainingReturnHref(params.get('from'))
  const groupParam = params.get('group') ?? ''
  const anatomyGroup = Object.hasOwn(muscleLabels, groupParam) ? groupParam as Muscle : ''
  const mainRef = useRef<HTMLElement>(null)
  const previousRoute = useRef(route)
  useEffect(() => {
    const from = previousRoute.current
    previousRoute.current = route
    const returnToNutrition = current === 'nutrition' && from.startsWith('nutrition/learn')
    if (from !== route && (learning || returnToNutrition || ['anatomy', 'library', 'training', 'workouts', 'settings', 'friends', 'nutrition', 'progress', 'alfred'].includes(current))) {
      mainRef.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    }
  }, [current, learning, route])

  const dashboard={day,setDay:setPickedDay,totals,goals,log,demo:state.demo}
  const active = tabForScreen(current)
  const action=(kind:string)=>{
    if(kind==='workout'){startOrResume();return}
    setModal({kind, day})
  }
  const close=()=>setModal(undefined)
  const info=(title:string,message:string)=>setModal({kind:'info',title,message})

  useEffect(()=>{
    const changed=()=>{setRoute(getRoute());setModal(undefined);window.scrollTo(0,0)}
    window.addEventListener('hashchange',changed)
    const updateJournal=(event:StorageEvent)=>{
      if (event.key === interfaceSettingsKey) {
        const updated = loadInterfaceSettings(localStorage)
        setSettings(updated)
        if (updated.setupDone) setSetup(current => current === 'first' ? null : current)
        return
      }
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

  useLayoutEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const applyTheme = () => {
      const choice = themeChoice(settings.theme, media.matches)
      root.dataset.theme = choice.attribute
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', choice.canvas)
      document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', choice.statusBar)
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [settings.theme])

  function saveSettings(patch: Partial<InterfaceSettings>) {
    try {
      const next = { ...loadInterfaceSettings(localStorage), ...patch }
      localStorage.setItem(interfaceSettingsKey, JSON.stringify(next))
      setSettings(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('Settings could not be saved. Check this browser’s storage and try again.')
      return false
    }
  }

  async function finishSetup(patch: Partial<InterfaceSettings>, start?: boolean) {
    if (setup === 'first' && !await persist(latest => ({ ...latest, demo: false }))) return
    if (!saveSettings(patch)) return
    window.scrollTo(0, 0)
    setSetup(null)
    if (start) startOrResume({ demo: setup === 'first' ? false : state.demo, plan: plannedWeek({ ...settings, ...patch })[0] })
  }

  function go(next:string) {
    close()
    if(next==='alfred')setChatId('')
    if(getRoute()!==next)window.location.hash=link(next)
  }
  async function persist(edit:(latest:State)=>State|undefined,message?:string,signal?:AbortSignal,afterSave?:()=>void) {
    const update=()=>{
      if(signal?.aborted)return false
      const next=edit(loadState(localStorage))
      if(!next)return false
      localStorage.setItem(storageKey,JSON.stringify(next))
      setState(next)
      setStorageError('')
      if(message)setNotice(message)
      afterSave?.()
      return true
    }
    try {
      return navigator.locks ? await navigator.locks.request(storageKey,update) : update()
    } catch {
      setStorageError(appName+' could not save to this browser. Free some storage and try again.')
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
      setStorageError('The journal was restored. '+appName+' could not clear workouts in progress. Free some storage and retry.')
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
      setStorageError(appName+' could not save to this browser. Free some storage and try again.')
      return false
    }
  }
  function writeSession(demo:boolean,workout:DraftWorkout|null) {
    try {
      if (workout && (demo ? loadState(localStorage).sample : loadState(localStorage).personal)
        .workouts.some(item => item.id === workout.id)) return null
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
      setStorageError(appName+' could not save to this browser. Free some storage and try again.')
      return undefined
    }
  }
  function startOrResume({ exercise, demo = state.demo, plan }: {
    exercise?: string
    demo?: boolean
    plan?: ReturnType<typeof nextPlannedWorkout>
  } = {}) {
    const currentDay = dateKey()
    const draftDay = pickedDay ?? (demo ? demoDay : currentDay)
    setToday(currentDay)
    const stored = activeSession(loadSessions(localStorage), demo)
    if (stored && !(demo ? loadState(localStorage).sample : loadState(localStorage).personal)
      .workouts.some(item => item.id === stored.id)) {
      if (exercise) {
        const sets = stored.sets
        const next = { id: uid(), exercise, reps: 0, weight: null, done: false }
        if (!writeSession(demo, { ...stored, sets: sets.length === 1 && !sets[0].exercise.trim()
          ? [{ ...next, id: sets[0].id }] : [...sets, next] })) return
      }
      setModal({ kind: 'session', resumed: true })
      return
    }

    const planned = plan ?? (demo ? undefined : nextPlannedWorkout(settings, draftDay))
    const exercises = exercise ? [exercise] : planned?.exercises.length ? planned.exercises : [demo ? 'Lat pulldown' : '']
    const draft: DraftWorkout = {
      id: uid(),
      day: draftDay,
      name: exercise ? exercise : demo ? 'Torso' : planned?.name ?? '',
      sets: exercises.map(name => ({ id: uid(), exercise: name, reps: 0, weight: null, done: false })),
    }
    if (writeSession(demo, draft)) setModal({ kind: 'session' })
  }
  function addExercise(exercise: string) {
    const stored = activeSession(loadSessions(localStorage), state.demo)
    if (stored && !journal.workouts.some(workout => workout.id === stored.id)) startOrResume({ exercise })
    else setModal({ kind: 'start-with-exercise', exercise })
  }

  async function finishSession(id: string, dropIncomplete = false) {
    if (finishing.current) return
    if (!navigator.locks) {
      setStorageError('This browser cannot safely finish a workout. Open '+appName+' on a supported browser.')
      return
    }
    finishing.current = true
    const demo = state.demo
    const key = demo ? 'sample' : 'personal'
    let pendingIncomplete: string[] = []
    try {
      // The journal ID is the receipt. Check it and the persisted draft under the journal lock.
      const saved = await persist(latest => {
        const journal = latest[key]
        if (journal.workouts.some(item => item.id === id)) return latest
        const file = loadSessions(localStorage)
        const draft = activeSession(file, demo)
        if (!draft || draft.id !== id) {
          setStorageError('This workout is no longer open.')
          return
        }
        setSessions(file)
        const incomplete = incompleteSets(draft)
        const finished = dropIncomplete ? withoutIncompleteSets(draft) : draft
        if (!withoutIncompleteSets(draft).sets.length) {
          setStorageError('Tap Done on at least one set before finishing.')
          return
        }
        if (incomplete.length && !dropIncomplete) {
          // Never save rows that were not marked Done. Ask first instead.
          pendingIncomplete = incomplete
          return
        }
        const result = validateFinishedWorkout(finished)
        if ('error' in result) {
          setStorageError(result.error)
          return
        }
        return {
          ...latest,
          [key]: { ...journal, workouts: [...journal.workouts, result.workout] },
        }
      }, 'Workout saved', undefined, () => {
        const file = loadSessions(localStorage)
        if (activeSession(file, demo)?.id === id) writeSessions(putSession(file, demo, null))
      })
      if (saved) go('workouts')
      else if (pendingIncomplete.length) setModal({ kind: 'finish-incomplete', title: id, sets: pendingIncomplete })
    } finally {
      finishing.current = false
    }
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
  function saveJournal(change:(latest:Journal)=>Partial<Journal>,message?:string,signal?:AbortSignal) {
    const key=state.demo?'sample':'personal'
    return persist(latest=>({...latest,[key]:{...latest[key],...change(latest[key])}}),message,signal)
  }
  function selectCurrentNutritionDay() {
    setToday(dateKey())
    setPickedDay(undefined)
  }
  function saveMeal(entry: Meal, signal?: AbortSignal) {
    return saveJournal(latest => ({ meals: saveEntry(latest.meals, entry) }), 'Meal saved', signal)
  }
  function updateDay(date: string, change: (log: DayLog) => DayLog, message: string) {
    return saveJournal(latest=>{
      const days={...latest.days}
      const changed=change({ ...days[date] })
      if(Object.keys(changed).length)days[date]=changed
      else delete days[date]
      return {days}
    }, message)
  }
  function saveLog(key: LogKey, value?: number) {
    return updateDay(day, changed => {
      if (value === undefined) {
        delete changed[key]
        if (key === 'sleep') delete changed.sleepQuality
      } else changed[key] = value
      return changed
    }, value === undefined ? 'Entry deleted' : 'Entry saved')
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
    const chat:Chat={id:uid(),prompt:text,response:summarize(journal,day,text,hydration.unit),time:'Today, '+new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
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
  const workoutHistory = useMemo(() => [...journal.workouts].reverse().sort((a, b) => b.day.localeCompare(a.day)), [journal.workouts])
  const coverage = current === 'progress' ? getJointActionCoverage(workoutHistory, day) : undefined
  const storedSession=activeSession(sessions,state.demo)
  const openSession=journal.workouts.some(workout => workout.id === storedSession?.id) ? null : storedSession
  const nextPlan = current === '' && !state.demo ? nextPlannedWorkout(settings, day) : undefined
  const sessionCard=openSession?{name:openSession.name,logged:loggedSets(openSession).length}:null

  function renderModal():{title:string;content:ReactNode}|undefined {
    if(!modal)return
    const {kind,meal,workout,logKey,slot}=modal
    const selectedDay = modal.day ?? day
    switch(kind) {
      case 'info': return {title:modal.title!,content:<p className="sheet-copy">{modal.message}</p>}
      case 'mode': return {title:state.demo?'Demo data':'My journal',content:<><p className="sheet-copy">{state.demo?'You are browsing sample data. Entries saved in this mode stay in the demo journal. Switch to My Journal for your own entries.':'Your entries are stored in this browser on this device. The demo has its own sample journal.'}</p><button className="primary" onClick={switchMode}>{state.demo?'Open My Journal':'Open Demo'}</button></>}
      case 'meals': return {title:'Meals',content:<><p className="sheet-copy">{formatDate(day)}</p><button className="primary" onClick={()=>action('meal')}><Icon name="plus" size={17}/>Log Meal</button><div className="sheet-list">{meals.length?meals.map(item=><Row key={item.id} icon="nutrition" label={item.name} arrow onClick={()=>openMeal(item)}/>):<p>No meals logged for this day.</p>}</div></>}
      case 'meal': return {title:meal?'Edit Meal':'Log Meal',content:<MealForm day={day} meal={meal} slot={slot} recent={recentMeals(journal.meals)} favorites={journal.favorites ?? []} onFavorite={(entry, on) => {
        const name = entry.name.trim().toLowerCase()
        void saveJournal(latest => ({
          favorites: on
            ? [...(latest.favorites ?? []).filter(item => item.name.trim().toLowerCase() !== name), { id: uid(), name: entry.name, ...mealValues(entry), slot: slotOf(entry) }]
            : (latest.favorites ?? []).filter(item => item.name.trim().toLowerCase() !== name),
        }), on ? 'Favorite saved' : 'Favorite removed')
      }} onSave={async entry=>{if(await saveMeal(entry))close()}}/>}
      case 'saved-foods': return { title: 'Saved foods and recipes', content: (
        <SavedFoods foods={journal.foods ?? []} recipes={journal.recipes ?? []} meals={journal.meals} favorites={journal.favorites ?? []}
          prefs={journal.foodSources} targets={targets} day={selectedDay} scan={() => action('barcode')}
          savePrefs={next => saveJournal(() => ({ foodSources: next }), 'Search sources saved')}
          saveFavorite={(favorite, name) => saveJournal(latest => ({
            favorites: favorite
              ? [...(latest.favorites ?? []).filter(item => item.name.trim().toLowerCase() !== name.trim().toLowerCase()), favorite]
              : (latest.favorites ?? []).filter(item => item.name.trim().toLowerCase() !== name.trim().toLowerCase()),
          }), favorite ? 'Favorite saved' : 'Favorite removed')}
          log={async entry => { const saved = await saveMeal(entry); if (saved) close(); return saved }}
          saveFood={food => saveJournal(latest => ({ foods: saveEntry(latest.foods ?? [], food) }), 'Food saved')}
          saveRecipe={recipe => saveJournal(latest => ({ recipes: saveEntry(latest.recipes ?? [], recipe) }), 'Recipe saved')}
          remove={(item, id) => saveJournal(latest => item === 'food'
            ? { foods: removeEntry(latest.foods ?? [], id) }
            : { recipes: removeEntry(latest.recipes ?? [], id) }, 'Deleted from saved foods')} />
      ) }
      case 'copy-diary': return { title: 'Copy meals', content: (
        <CopyDiary initialDestination={selectedDay} meals={journal.meals} copy={async (entries, destination) => {
          const copied = entries.map(entry => ({ ...entry, id: uid(), day: destination, slot: slotOf(entry) }))
          const saved = await saveJournal(latest => ({ meals: [...latest.meals, ...copied] }), 'Meals copied')
          if (saved) {
            if (destination !== day) setPickedDay(destination)
            close()
          }
          return saved
        }} />
      ) }
      case 'barcode': return { title: 'Scan barcode', content: (
        <BarcodeScanner demo={state.demo} onManualMeal={() => {
          selectCurrentNutritionDay()
          action('meal')
        }} onAdd={async (name, values, signal, extra) => {
          const saved = await saveMeal({ id: uid(), day: state.demo ? demoDay : dateKey(), name, ...values, slot: extra.slot, source: 'barcode', ...(extra.micros ? { micros: extra.micros } : {}) }, signal)
          if (saved && !signal.aborted) {
            selectCurrentNutritionDay()
            close()
          }
          return saved
        }} />
      )}
      case 'meal-detail': return {title:meal!.name,content:<><p className="sheet-copy">{formatDate(meal!.day)} · {slotLabels[slotOf(meal!)]}</p>
        <FoodDetail name={meal!.name} source={meal!.source === 'facts' ? 'Open Food Facts' : meal!.source === 'barcode' ? 'Open Food Facts' : 'Logged meal'} serving="1 serving" base={mealValues(meal!)} targets={targets} />
        <FoodPhoto photo={meal!.photo} onChange={async photo => {
          const id = meal!.id
          const saved = await saveJournal(latest => ({
            meals: latest.meals.map(item => {
              if (item.id !== id) return item
              const next = { ...item }
              if (photo) next.photo = photo
              else delete next.photo
              return next
            }),
          }), photo ? 'Photo added' : 'Photo removed')
          if (saved) setModal(current => current?.kind === 'meal-detail' && current.meal?.id === id
            ? { ...current, meal: { ...current.meal, photo } } : current)
        }} />
        <div className="sheet-list">{(['calories','protein','carbs','fat'] as const).filter(key=>meal![key]!==undefined).map(key=><Row key={key} icon={key} label={goalLabels[key]} end={fmt(meal![key]!)}/>)}{microDefs.filter(item=>meal!.micros?.[item.key]!==undefined).map(item=><Row key={item.key} icon="nutrition" label={item.label} end={fmt(meal!.micros![item.key]!)+' '+item.unit}/>)}</div><button className="primary" onClick={()=>setModal({kind:'meal',meal})}>Edit Meal</button><button className="secondary danger" onClick={()=>setModal({kind:'delete-meal',meal})}>Delete Meal</button></>}
      case 'delete-meal': return {title:'Delete meal?',content:<Confirm text={'Remove '+meal!.name+' from this day’s meals?'} cancel={()=>openMeal(meal!)} onConfirm={async ()=>{if(await saveJournal(latest=>({meals:removeEntry(latest.meals,meal!.id)}),'Meal deleted'))close()}}/>}
      case 'totals': return {title:'Nutrition Totals',content:<><p className="sheet-copy">{formatDate(day)}</p><div className="sheet-list">{(['calories','protein','carbs','fat'] as const).map(key=><Row key={key} icon={key} label={goalLabels[key]} end={fmt(totals[key])}/>)}</div></>}
      case 'session': {
        const draft=openSession
        if(!draft)return
        return {title:modal.resumed?'Resume workout':'Start workout',content:<><p className="sheet-copy">{formatDate(draft.day)}</p><WorkoutForm key={draft.id} day={draft.day} demo={state.demo} detailed={detailed} history={journal.workouts} workout={draft} onDraft={next=>writeSession(state.demo,next)} onDiscard={()=>setModal({kind:'discard-session'})} onFinish={id=>{void finishSession(id)}}/></>}
      }
      case 'finish-incomplete': return {
        title: 'Finish without open sets?',
        content: <>
          <p className="sheet-copy">These sets are not marked Done. Finishing now leaves them out of history.</p>
          <ul className="sheet-copy incomplete-sets">{(modal.sets ?? []).map(item => <li key={item}>{item}</li>)}</ul>
          <button className="secondary" onClick={() => setModal({ kind: 'session', resumed: true })}>Keep editing</button>
          <button className="primary" onClick={() => { void finishSession(modal.title!, true) }}>Finish without them</button>
        </>,
      }
      case 'start-with-exercise': return {
        title: `Start a workout with ${modal.exercise}?`,
        content: <Confirm text="This creates a workout draft." confirmLabel="Start workout"
          cancel={close} onConfirm={() => startOrResume({ exercise: modal.exercise })} />,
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
              detailed={detailed}
              history={journal.workouts}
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
      case 'workout-detail': {
        const records = detailed ? personalRecords(workout!, journal.workouts) : undefined
        return { title: workout!.name, content: <>
          <p className="sheet-copy">{formatDate(workout!.day)}</p>
          <div className="sheet-list">{workout!.sets.map(set => (
            <Row key={set.id} icon="workouts" label={set.exercise}
              description={detailed ? [set.rir !== undefined ? `${set.rir} reps left` : '', set.tempo ? `Tempo ${set.tempo}` : ''].filter(Boolean).join(' · ') || undefined : undefined}
              end={<>{set.reps} reps · {fmt(set.weight)} lb{records?.has(set.id) && <abbr className="pr-tag" title={prHint}>PR</abbr>}</>} />
          ))}</div>
          <div className="sheet-list">{[...new Set(workout!.sets.map(set => set.exercise))].map(name =>
            <button key={name} type="button" className="secondary" onClick={() => setModal({ kind: 'strength', exercise: name, workout })}>Chart {name}</button>)}
          </div>
          <button className="primary" onClick={() => setModal({ kind: 'workout', workout })}>Edit Workout</button>
          <button className="secondary danger" onClick={() => setModal({ kind: 'delete-workout', workout })}>Delete Workout</button>
        </> }
      }
      case 'strength': {
        const named = modal.exercise ?? ''
        const focus = workout ?? journal.workouts.find(item => item.day === selectedDay && item.sets.some(set => set.exercise === named))
        return {title: named || 'Strength', content:<OneRepChart workouts={journal.workouts} exercise={named} end={selectedDay} workoutId={focus?.id} />}
      }
      case 'delete-workout': return {title:'Delete workout?',content:<Confirm text={'Remove '+workout!.name+' from workout history?'} cancel={()=>openWorkout(workout!)} onConfirm={async ()=>{if(await saveJournal(latest=>({workouts:removeEntry(latest.workouts,workout!.id)}),'Workout deleted'))close()}}/>}
      case 'steps': return {title:'Log Steps',content:<><p className="sheet-copy">{formatDate(day)}</p><LogForm kind="steps" value={log.steps} onSave={async value=>{if(await saveLog('steps',value))close()}} onClear={()=>setModal({kind:'delete-log',logKey:'steps'})}/></>}
      case 'sleep': return {title:'Log sleep',content:<form onSubmit={async event=>{
        event.preventDefault()
        const form=new FormData(event.currentTarget)
        const hours=Number(form.get('hours'))
        const quality=String(form.get('quality')??'')
        if(!Number.isFinite(hours)||hours<0||hours>24) return
        const score=quality===''?undefined:Number(quality)
        if(await updateDay(day, changed=>{
          changed.sleep=hours
          if(score!==undefined&&score>=1&&score<=5) changed.sleepQuality=score
          else delete changed.sleepQuality
          return changed
        },'Sleep saved')) close()
      }}><p className="sheet-copy">{formatDate(day)}</p>
        <label>Sleep (hours)<input name="hours" type="number" inputMode="decimal" min="0" max="24" step="any" defaultValue={log.sleep} required/></label>
        <label>Quality, if you want to rate it<select name="quality" defaultValue={log.sleepQuality??''}><option value="">No rating</option>{[1,2,3,4,5].map(score=><option key={score} value={score}>{score} / 5</option>)}</select></label>
        <button className="primary" type="submit">Save Entry</button>
        {log.sleep!==undefined&&<button type="button" className="secondary danger" onClick={()=>setModal({kind:'delete-log',logKey:'sleep'})}>Delete Entry</button>}
      </form>}
      case 'cardio': return {title:'Log cardio',content:<form onSubmit={async event=>{
        event.preventDefault()
        const form=new FormData(event.currentTarget)
        const minutes=Number(form.get('minutes'))
        const name=String(form.get('name')??'').trim()
        const goalRaw=String(form.get('goal')??'').trim()
        const goal=goalRaw===''?undefined:Number(goalRaw)
        if(!Number.isFinite(minutes)||minutes<0||minutes>1440) return
        if(goal!==undefined&&(!Number.isFinite(goal)||goal<=0||goal>100000)) return
        const saved=await saveJournal(latest=>{
          const days={...latest.days}
          const current={...days[day]}
          current.cardioMinutes=minutes
          if(name) current.cardioName=name
          else delete current.cardioName
          days[day]=current
          return { days, cardioGoalMinutes: goal }
        },'Cardio saved')
        if(saved) close()
      }}><p className="sheet-copy">{formatDate(day)}. Minutes are whatever you log. There is no default weekly goal.</p>
        <label>Minutes<input name="minutes" type="number" inputMode="numeric" min="0" max="1440" step="1" defaultValue={log.cardioMinutes} required/></label>
        <label>Activity name<input name="name" maxLength={80} defaultValue={log.cardioName} placeholder="Optional"/></label>
        <label>Weekly minute goal<input name="goal" type="number" inputMode="numeric" min="1" max="100000" step="1" defaultValue={journal.cardioGoalMinutes} placeholder="Blank means no goal"/></label>
        <button className="primary" type="submit">Save cardio</button>
      </form>}
      case 'water': {
        const selectedLog = journal.days[selectedDay] ?? {}
        return { title: 'Log water', content: (
          <WaterLog day={selectedDay} log={selectedLog} hydration={hydrationSummary(selectedLog, savedWaterGoal, hydrationBody, journal.hydration)}
            add={ml => {
              const entry = { id: uid(), ml }
              return updateDay(selectedDay, current => ({ ...current, waterEntries: [...(current.waterEntries ?? []), entry] }), 'Water logged')
            }}
            remove={id => updateDay(selectedDay, current => {
              if (id === undefined) delete current.water
              else {
                const entries = removeEntry(current.waterEntries ?? [], id)
                if (entries.length) current.waterEntries = entries
                else delete current.waterEntries
              }
              return current
            }, 'Water entry removed')} />
        ) }
      }
      case 'hydration-settings': return { title: 'Hydration settings', content: (
        <HydrationSettingsForm hydration={hydration} stored={journal.hydration} save={async settings => {
          const saved = await saveJournal(() => ({ hydration: settings }), 'Hydration settings saved')
          if (saved) close()
          return saved
        }} />
      ) }
      case 'delete-log': return {title:'Delete entry?',content:<Confirm text="Remove this entry for the selected date?" cancel={()=>action(logKey!)} onConfirm={async ()=>{if(await saveLog(logKey!))close()}}/>}
      case 'targets': return {title:'Macro targets',content:state.demo
        ? <><p className="sheet-copy">The demo uses sample goals. Switch to My Journal to type your own. Atlas will not choose them.</p><button className="primary" onClick={switchMode}>Open My Journal</button></>
        : <MacroTargetsForm plan={state.macroPlan} overrides={state.targetOverrides} goals={state.goals} loggedWeight={weightOnOrBefore(journal.weightHistory, day)} onSave={async (plan, overrides, macroGoals)=>{
          if(await persist(latest=>{
            const next={...latest, goals:{...latest.goals, ...macroGoals}}
            if(plan) next.macroPlan=plan
            else delete next.macroPlan
            if(overrides) next.targetOverrides=overrides
            else delete next.targetOverrides
            return next
          },'Goals saved')) close()
        }}/>}
      case 'weight': return { title: 'Log measurement', content: (
        <form onSubmit={async event => {
          event.preventDefault()
          const kg = Number(new FormData(event.currentTarget).get('weight'))
          if (kg <= 0 || kg > 500 || !Number.isFinite(kg)) return
          if (await saveJournal(latest => ({ weightHistory: { ...latest.weightHistory, [selectedDay]: kg } }), 'Measurement saved')) close()
        }}>
          <p className="sheet-copy">{formatDate(selectedDay)}</p>
          <label>Weight (kg)<input name="weight" type="number" inputMode="decimal" defaultValue={journal.weightHistory?.[selectedDay]}
            min=".1" max="500" step="any" required /></label>
          <button className="primary">Save measurement</button>
          {journal.weightHistory?.[selectedDay] !== undefined && <button className="secondary" type="button" onClick={async () => {
            if (await saveJournal(latest => {
              const weightHistory = { ...latest.weightHistory }
              delete weightHistory[selectedDay]
              return { weightHistory }
            }, 'Measurement removed')) close()
          }}>Remove measurement</button>}
        </form>
      ) }
      case 'goals': return { title: 'Edit Goals', content: (
        <GoalForm goals={rawGoals} demo={state.demo} hydration={hydration} onSave={async (goals, waterTargetMl) => {
          const goalKey = state.demo ? 'sampleGoals' : 'goals'
          const journalKey = state.demo ? 'sample' : 'personal'
          if (await persist(latest => {
            const next = { ...latest, [goalKey]: goals }
            if (waterTargetMl !== undefined) {
              const journal = latest[journalKey]
              next[journalKey] = {
                ...journal, hydration: { unit: journal.hydration?.unit ?? hydration.unit, targetMl: waterTargetMl },
              }
            }
            return next
          }, 'Goals saved')) close()
        }} />
      ) }
      case 'profile': return {title:'Edit Profile',content:<ProfileForm profile={person} onSave={async next=>{if(await saveProfile(next))close()}}/>}
      case 'notifications': return {title:'Notifications',content:<><p className="sheet-copy">You’re all caught up. This preview can save your preference on this device.</p><label className="checkbox"><input type="checkbox" checked={state.reminders} onChange={event=>{const reminders=event.target.checked;void persist(latest=>({...latest,reminders}))}}/>Save preference for workout reminders</label></>}
      case 'preferences': return {title:'Nutrition Preferences',content:<form onSubmit={async event=>{event.preventDefault();const value=String(new FormData(event.currentTarget).get('note')??'').trim();if(await persist(latest=>({...latest,preference:value}),'Preference saved'))close()}}><label>Meal notes<textarea name="note" defaultValue={state.preference} maxLength={300} placeholder="Add a note for yourself"/></label><button className="primary" type="submit">Save Preference</button></form>}
      case 'integrations': return {title:'Health Integrations',content:<p className="sheet-copy">No wearables are connected. Use Home to log steps, sleep and hydration manually.</p>}
      case 'privacy': return {
        title:'Privacy & Account',
        content:<>
          <p className="sheet-copy">Your entries and Alfred summaries stay on this device.</p>
          <JournalBackup readJournal={()=>loadState(localStorage)} onRestore={restoreBackup}/>
          <button className="secondary" onClick={()=>action('mode')}>{state.demo?'Open My Journal':'Open Demo'}</button>
          <small className="build-label">Build {build}</small>
        </>,
      }
      case 'chats': return {title:'Recent Chats',content:<div className="sheet-list">{journal.chats.length?journal.chats.map(chat=><Row key={chat.id} icon="chat" label={chat.prompt} description={chat.time} arrow onClick={()=>{setChatId(chat.id);close()}}/>):<p>No conversations yet.</p>}</div>}
    }
  }

  if (setup === 'redo' || (setup === 'first' && !route)) return <main className="app setup-shell">
    <Onboarding settings={settings} finish={(patch, start) => { void finishSetup(patch, start) }}
      cancel={setup === 'redo' ? () => setSetup(null) : undefined} />
    {storageError && <p className="toast error" role="alert">{storageError}</p>}
  </main>

  const sheet=renderModal()
  const titles: Record<string, string> = {
    '': 'Home', workouts: 'Workouts', nutrition: 'Nutrition', progress: 'Progress', alfred: 'Alfred',
    library: 'Exercise Library', profile: 'Profile', settings: 'Settings', steps: 'Steps', calories: 'Calories',
    anatomy: 'Anatomy', training: 'Training', friends: 'Friends',
  }
  return <MotionConfig reducedMotion="user"><div className={'app '+(current==='alfred'?'alfred-shell':'')} data-route={current||'home'} data-build={build}>
    <header className="top" data-collapsed={collapsed || undefined}>
      <a className="wordmark" href={link('')} aria-label={appName + ' Home'}><BrandMark /></a>
      <span className="compact-title" aria-hidden="true">{titles[current]}</span>
      <div>
        <button aria-label="Notifications" className="icon-button" onClick={() => action('notifications')}><Icon name="bell" size={21} /></button>
        <a aria-label="Profile and settings" className="icon-button" href={link('settings')}><Icon name="settings" size={21} /></a>
      </div>
    </header>
    <motion.main id="screen" ref={mainRef} data-screen={route}
      animate={route || 'home'}
      variants={{ [route || 'home']: reducedMotion ? { opacity: 1, y: 0 } : { opacity: [0.92, 1], y: [4, 0] } }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 31 }}>
      {current==='' && <Home {...dashboard} hydration={hydration} empty={!hasEntries(journal)} history={journal.workouts} detailed={detailed} plan={nextPlan} plannedDays={state.demo ? [] : settings.days} workoutDone={workoutHistory.some(item=>item.day===day)} session={sessionCard} go={go} action={action}
        weightKg={weightOnOrBefore(journal.weightHistory, day)}
        cardioMinutes={weekMinutes(journal.days, day, item => item.cardioMinutes).total}
        cardioLogged={weekMinutes(journal.days, day, item => item.cardioMinutes).logged > 0}
        cardioGoal={journal.cardioGoalMinutes}
        sleepAverageHours={sleepAverage(journal.days, day)}
        sleepQuality={log.sleepQuality} />}
      {current==='nutrition' && !learning && <Nutrition {...dashboard} meals={meals} go={go} openMeals={()=>action('meals')} openMeal={openMeal} openTotals={()=>action('totals')} openScanner={()=>action('barcode')} targets={targets} burned={log.burned} openTargets={()=>action('targets')} addToSlot={slot=>setModal({kind:'meal',slot})}
        hydration={hydration} openWater={()=>action('water')} openHydrationSettings={()=>action('hydration-settings')} openSavedFoods={()=>action('saved-foods')} openCopy={()=>action('copy-diary')} detailed={detailed} removeMeal={meal=>setModal({kind:'delete-meal',meal})}/>}
      {current==='steps' && <Steps {...dashboard} go={go} action={action} info={info}/>}
      {current==='calories' && <Calories {...dashboard} go={go} info={info}/>}
      {current==='settings' && <InterfaceSettingsScreen settings={settings} save={saveSettings}
        redo={() => { window.scrollTo(0, 0); setSetup('redo') }} backup={() => action('privacy')} targets={() => action('targets')} targetsSet={['calories','protein','carbs','fat'].some(key => state.goals[key as 'calories'] > 0)} switchJournal={() => action('mode')} hydration={() => action('hydration-settings')} />}
      {current==='friends' && <Friends person={person} history={workoutHistory} today={state.demo ? demoDay : today} detailed={detailed}/>}
      {current==='profile' && <Profile person={person} demo={state.demo} goals={goals} totals={totals} log={log} workoutCount={workoutHistory.length} onPhoto={onPhoto} action={action}/>}
      {current === 'alfred' && <Alfred demo={state.demo} chats={journal.chats} prompt={prompt}
        setPrompt={setPrompt} chat={journal.chats.find(item => item.id === chatId)} send={send}
        back={() => setChatId('')} history={() => action('chats')} info={info}
        workout={workoutHistory[0]} totals={meals.length ? totals : undefined}
        openWorkout={() => { if (workoutHistory[0]) openWorkout(workoutHistory[0]) }}
        openNutrition={() => go('nutrition')} />}
      {current==='workouts' && <div className="screen connecting"><div className="screen-heading"><p>{formatDate(day)}</p><h1 tabIndex={-1}>Workouts</h1></div>
        <Calendar day={day} change={setPickedDay} />
        <section className="panel training"><div className="training-link"><span>{sessionCard?'In progress':state.demo?'Today’s Training':'Training'}</span><strong>{sessionCard?sessionCard.name.trim()||'Workout':state.demo?'Torso':'Start a Workout'}</strong><small>{sessionCard?sessionCard.logged?sessionCard.logged+' set'+(sessionCard.logged===1?'':'s')+' logged':'No sets logged yet':state.demo?'Back • Shoulders • Chest':'Record exercises and sets'}</small></div><button className={sessionCard?'start resume':'start'} onClick={()=>action('workout')}><Icon name="play" size={15}/>{sessionCard?'Resume workout':'Start workout'}</button></section>
        <section className="panel list">
          <Row icon="workouts" label="Exercise Library" arrow href="#/library"/>
          <Row icon="activity" label="Anatomy" arrow href="#/anatomy"/>
          <Row icon="workouts" label="Training" arrow href="#/training"/>
        </section>
        <section className="panel workout-folder" aria-label="My workouts">
          <div className="folder-head"><h2>My workouts</h2>
            <div className="nutrition-actions">
              <a className="icon-button" href="#/training/splits" aria-label="Browse plans"><Icon name="search" size={18} /></a>
              <button type="button" className="icon-button" aria-label="Add workout" onClick={() => action('workout')}><Icon name="plus" size={18} /></button>
            </div>
          </div>
          {plannedWeek(settings).length ? plannedWeek(settings).map(plan => (
            <article className="workout-card" key={plan.day}>
              <div className="workout-card-top">
                <strong>{plan.name}</strong>
                {/full body/i.test(plan.name) && <span className="chip">Full body</span>}
                {/upper/i.test(plan.name) && <span className="chip">Upper</span>}
                {/lower/i.test(plan.name) && <span className="chip">Lower</span>}
              </div>
              <p className="form-note">{plan.exercises.length} exercises</p>
              <button type="button" className="primary" onClick={() => startOrResume({ plan })}>Start {plan.name}</button>
            </article>
          )) : <p className="form-note">No plan on your training days yet. Browse plans, or start a workout and add exercises as you go.</p>}
        </section>
        <section className="panel list"><SectionTitle title="Workout History"/>{workoutHistory.length?workoutHistory.map(workout=><Row key={workout.id} icon="workouts" label={workout.name} description={formatDate(workout.day)} end={workout.sets.length+' set'+(workout.sets.length===1?'':'s')} arrow onClick={()=>openWorkout(workout)}/>):<p className="empty">Your saved workouts will appear here.</p>}</section>
      </div>}
      {current==='progress' && <div className="screen connecting"><div className="screen-heading"><p>{formatDate(day)}</p><h1 tabIndex={-1}>Progress</h1></div>
        <Calendar day={day} change={setPickedDay} />
        <section className="panel list" aria-label="Strength charts">
          <SectionTitle title="Estimated 1RM" />
          {exercisesWithEstimates(journal.workouts, day).length
            ? exercisesWithEstimates(journal.workouts, day).map(name =>
              <Row key={name} icon="progress" label={name} description="Chart" arrow onClick={() => setModal({ kind: 'strength', exercise: name })} />)
            : <p className="empty">Log a weighted set to see an estimated 1RM.</p>}
        </section>
        <ProgressPanels workouts={journal.workouts} day={day} weights={journal.weightHistory}
          trackWeight={() => action('weight')} coverage={coverage && <JointActionCoverage coverage={coverage}
            onOpen={movement => setModal({ kind: 'joint-action', movement })} />} />
        <section className="panel list"><SectionTitle title="Daily Summary"/>
          <Row icon="steps" label="Steps" end={log.steps===undefined?'—':fmt(log.steps)} arrow onClick={()=>go('steps')}/>
          <Row icon="nutrition" label="Meals logged" end={meals.length} arrow onClick={()=>go('nutrition')}/>
          <Row icon="workouts" label="Workouts saved" end={workoutHistory.filter(workout=>workout.day===day).length} arrow onClick={()=>go('workouts')}/>
          <Row icon="sleep" label="Sleep" end={log.sleep===undefined?'—':fmt(log.sleep)+' hr'} arrow onClick={()=>action('sleep')}/>
          <Row icon="water" label="Hydration" end={hydration.hasEntries ? waterLabel(hydration.totalMl, hydration.unit) : '—'} arrow onClick={()=>action('water')}/>
        </section>
        <section className="panel list"><SectionTitle title="Daily History"/>{[...new Set([...Object.keys(journal.days).filter(key=>Object.values(journal.days[key]).some(value=>value!==undefined)),...journal.meals.map(item=>item.day),...workoutHistory.map(item=>item.day)])].sort().reverse().map(key=><Row key={key} icon="calendar" label={formatDate(key)} end={key===day?'Selected':undefined} arrow onClick={()=>setPickedDay(key)}/>)}{!Object.keys(journal.days).length&&!journal.meals.length&&!workoutHistory.length&&<p className="empty">Log an entry to see it here.</p>}</section>
      </div>}
      <ExerciseLibrary active={current === 'library'} exercisePath={section} detailed={detailed} addToWorkout={addExercise} history={workoutHistory} demo={state.demo} anatomyBack={anatomyReturnHref(params.get('from'))} trainingBack={trainingBack} />
      <Anatomy active={current === 'anatomy'} tab={section} id={entry} initialGroup={anatomyGroup} trainingBack={trainingBack} libraryBack={libraryBack}/>
      <NutritionLearn active={learning} id={entry} />
      <Training
        active={current === 'training'}
        tab={section}
        id={entry}
        libraryBack={current === 'training' ? libraryBack : undefined}
        nutritionBack={current === 'training' && section === 'principles'
          ? nutritionTopicReturnHref(params.get('nutritionTopic'), entry)
          : undefined}
      />
      {current==='missing' && <div className="screen connecting"><h1>Page not found</h1><button className="start" onClick={()=>go('')}>Go Home</button></div>}
    </motion.main>
    <footer className="mode-line"><button onClick={()=>action('mode')}>{state.demo?'Demo data':'My Journal · On this device'}</button>{current==='alfred'&&<span> · Local responses</span>}</footer>
    <BottomNav tabs={tabs} active={active} go={go} target="screen"/>
    {notice && <div className="toast" role="status">{notice}</div>}
    {!sheet&&storageError&&<div className="toast error" role="alert">{storageError}</div>}
    {sheet && <Sheet key={modal!.kind} title={sheet.title} close={close}>{storageError&&<p className="error" role="alert">{storageError}</p>}{sheet.content}</Sheet>}
  </div></MotionConfig>
}

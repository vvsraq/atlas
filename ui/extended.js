import { card, esc, formatNumber as n, icon, localDate, week } from './design.js';

const button = (action, text, attrs='', classes='') => `<button type="button" class="action-button ${classes}" data-action="${action}" ${attrs}>${text}</button>`;
const label = (name, detail='') => `<div><strong>${esc(name)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</div>`;
const showDate = date => localDate(date).toLocaleDateString('en-US', {month:'short',day:'numeric'});
export const unitWeight = (value, metric) => n(metric && value != null ? value / 2.2046226218 : value);
export function workoutView(context) {
  const {state, date, store} = context;
  const active = state.activeWorkout;
  const metric = state.settings.units === 'metric';
  const unit = metric ? 'kg' : 'lb';
  const exerciseName = id => state.exercises.find(exercise => exercise.id === id)?.name ?? 'Exercise';
  const setLabel = set => `${unitWeight(set.weight,metric)} ${unit} × ${set.reps}${set.rir != null ? ` · ${set.rir} RIR` : ''}`;
  const recent = [...state.workouts].reverse().slice(0,12);
  const selectedWorkout = context.workoutId && state.workouts.find(workout => workout.id === context.workoutId);
  const header = `<header><div><h1 class="page-title">Workouts</h1><p class="muted">${showDate(date)}</p></div>${button('exercise-library','Exercises')}</header>`;
  if (selectedWorkout) {
    const elapsed = Math.round((selectedWorkout.endedAt - selectedWorkout.startedAt)/60000);
    return `<div class="standard-page">${header}${card(`<h2 class="section-title">${esc(selectedWorkout.name)}</h2><p class="muted">${showDate(selectedWorkout.date)} · ${elapsed} min</p>
      ${selectedWorkout.sets.map(set => `<div class="list-row">${label(exerciseName(set.exerciseId),setLabel(set))}</div>`).join('')}
      ${button('workout-history','Back to history')}`,'panel')}</div>`;
  }
  const activePanel = active ? card(`
    <h2 class="section-title">${esc(active.name)}</h2>
    <p class="muted">Started ${showDate(active.date)} · <span data-elapsed="${active.startedAt}"></span></p>
    ${active.restUntil ? `<p role="timer">Rest <strong data-countdown="${active.restUntil}"></strong></p>` : ''}
    <div class="button-row">${button('log-set','Add set','','primary')}${button('start-rest','Rest timer')}${button('finish-workout','Finish')}</div>
    ${active.exerciseIds.map(id => {
      const sets = active.sets.filter(set => set.exerciseId === id);
      const previous = recent.find(workout => workout.sets.some(set => set.exerciseId === id))?.sets.filter(set => set.exerciseId === id).at(-1);
      return `<div class="list-row">${label(exerciseName(id),sets.map(setLabel).join(' · ') || (previous ? 'Previous '+setLabel(previous) : 'Ready to log'))}${button('log-set','+',`data-id="${esc(id)}" aria-label="Add set for ${esc(exerciseName(id))}"`)}</div>`;
    }).join('')}
    <div class="button-row">${active.sets.length ? button('undo-set','Undo last set') : ''}${button('cancel-workout','Discard workout')}</div>
  `,'panel') : card(`<h2 class="section-title">Routines</h2>
    ${state.routines.map(routine=>`<div class="list-row">${label(routine.name,`${routine.exerciseIds.length} exercises · ${routine.subtitle}`)}<div class="button-row">${button('start-workout','Start',`data-id="${esc(routine.id)}"`)}${button('edit-routine',icon('pencil',15),`data-id="${esc(routine.id)}" aria-label="Edit ${esc(routine.name)}"`)}</div></div>`).join('')}
    <div class="button-row">${button('start-workout','Quick workout')}${button('edit-routine','Create routine')}</div>`,'panel');
  return `<div class="standard-page">${header}${week(date)}${activePanel}
    ${card(`<h2 class="section-title">History</h2>${recent.length ? recent.map(workout => `<button class="list-row" data-action="view-workout" data-id="${esc(workout.id)}">${label(workout.name,`${showDate(workout.date)} · ${workout.sets.length} sets`)}${icon('chevron',16)}</button>`).join('') : '<p class="empty-note">Completed workouts appear here.</p>'}`,'panel')}
    ${card(`<h2 class="section-title">Personal records</h2>${store.analytics(date,365).records.slice(0,6).map(record=>`<div class="list-row">${label(record.name,setLabel(record))}<small>${showDate(record.date)}</small></div>`).join('') || '<p class="empty-note">Log workout sets to see your best lifts.</p>'}`,'panel')}</div>`;
}
const metrics = {steps:'Steps',weight:'Body weight',sleep:'Sleep',distance:'Distance',activeEnergy:'Active energy',calories:'Nutrition intake',workouts:'Workout sets',strength:'Strength',hrv:'Heart rate variability',restingHR:'Resting heart rate',fatigue:'Fatigue',water:'Hydration'};
export function progressView(context) {
  const {date,store,state,range,graphMetric,point,exerciseId} = context;
  const result = store.analytics(date,range);
  const unitMetric = state.settings.units === 'metric';
  const convert = value => value == null ? null : graphMetric === 'weight' || graphMetric === 'strength'
    ? (unitMetric ? value/2.2046226218 : value) : graphMetric === 'distance' && unitMetric ? value*1.609344
    : graphMetric === 'water' && unitMetric ? value*29.5735296 : value;
  const units = {weight:unitMetric?' kg':' lb',strength:unitMetric?' kg':' lb',distance:unitMetric?' km':' mi',sleep:' hr',calories:' kcal',activeEnergy:' kcal',hrv:' ms',restingHR:' bpm',water:unitMetric?' mL':' fl oz'};
  const values = result.days.map(entry => {
    if (graphMetric === 'workouts') return entry.workouts.reduce((sum,workout)=>sum+workout.sets.length,0);
    if (graphMetric !== 'strength') return entry[graphMetric];
    const sets = entry.workouts.flatMap(workout => workout.sets).filter(set => set.exerciseId === exerciseId);
    return sets.length ? Math.max(...sets.map(set=>set.weight)) : null;
  });
  const max = Math.max(1,...values.filter(value=>value!=null));
  const at = Math.min(point ?? values.length-1, values.length-1);
  const meaningful = values.some(value=>value!=null);
  const previous = store.analytics(result.days[0]?.date ?? date, range+1).days.slice(0,-1);
  const goal = state.goals.calories;
  const knownIntake = result.days.filter(entry=>entry.calories!=null).length;
  return `<div class="standard-page"><header><div><h1 class="page-title">Progress</h1><p class="muted">Through ${showDate(date)}</p></div>${button('log-weight','Log weight')}</header>
    ${card(`<div class="button-row">${[7,14,30,90].map(span=>button('chart-range',span+' days',`data-value="${span}" aria-pressed="${range===span}"`,range===span?'primary':'')).join('')}</div>
    <div class="button-row"><label>Metric <select data-change="chart-metric">${Object.entries(metrics).map(([key,title])=>`<option value="${key}" ${graphMetric===key?'selected':''}>${esc(title)}</option>`).join('')}</select></label>
    ${graphMetric === 'strength' ? `<label>Exercise <select data-change="chart-exercise">${state.exercises.map(exercise=>`<option value="${esc(exercise.id)}" ${exerciseId===exercise.id?'selected':''}>${esc(exercise.name)}</option>`).join('')}</select></label>` : ''}</div>
    ${meaningful ? `<div class="progress-bars" style="grid-template-columns:repeat(${range},minmax(1px,1fr));gap:min(4px,0.75vw,${300/range}px)" aria-label="${metrics[graphMetric]} chart">${values.map((value,index)=>`<button data-action="chart-point" data-value="${index}" style="height:${Math.max(2,(value??0)/max*100)}%;opacity:${value==null?.18:1}" aria-pressed="${at===index}" aria-label="${showDate(result.days[index].date)}, ${value==null?'no data':n(convert(value))+(units[graphMetric]??'')}" title="${showDate(result.days[index].date)}"></button>`).join('')}</div>
    <p class="muted">${showDate(result.days[at].date)} · ${values[at]==null?'No recorded value':n(convert(values[at]))+(units[graphMetric]??'')}</p>` : '<p class="empty-note">No entries for this metric in the selected range.</p>'}`,'panel')}
    ${card(`<h2 class="section-title">Consistency</h2><p>${result.consistency.workoutDays} workout days in this period</p><p class="muted">${previous.filter(entry=>entry.workouts.length).length} workout days in the previous period</p><p class="muted">${knownIntake} days with nutrition logged${goal && knownIntake ? ` · ${n(result.averages.calories)} kcal logged daily on average` : ''}</p>`,'panel')}
    ${card(`<h2 class="section-title">Recovery</h2><p class="muted">${result.averages.sleep == null?'No sleep logged':n(result.averages.sleep)+' hr average sleep'} · ${result.days.filter(entry=>entry.restDay).length} recorded rest days</p>${context.day.readiness ? `<p class="muted">Readiness estimate ${context.day.readiness.score}/100 from logged sleep and fatigue.</p>` : ''}${button('log-recovery','Log recovery')}`,'panel')}
    ${card(`<h2 class="section-title">Personal records in range</h2>${result.records.map(record=>`<div class="list-row">${label(record.name,`${unitWeight(record.weight,unitMetric)} ${unitMetric?'kg':'lb'} × ${record.reps}`)}<small>${showDate(record.date)}</small></div>`).join('') || '<p class="empty-note">Complete a workout to start tracking records.</p>'}`,'panel')}</div>`;
}

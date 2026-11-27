import { createStore, memoryStorage, DEMO_DATE, shiftDate, todayKey } from '../core/store.js';
import { card, esc, formatNumber, icon, ring, week } from './design.js';
import { renderReference } from './screens.js';
import { renderAlfred, handleAlfredAction, handleAlfredSubmit } from './alfred.js';
import { progressView, workoutView } from './extended.js';
import { dialogFor, exerciseResults, foodResults, submitAtlas } from './forms.js';

const query = new URLSearchParams(location.search);
const previewLink = query.get('demo') === '1';
const capture = query.get('capture') === '1' && previewLink;
const native = Boolean(globalThis.webkit?.messageHandlers?.atlasNative);
document.documentElement.classList.toggle('capture',capture);
document.documentElement.classList.toggle('native',native);
const store = createStore(capture ? memoryStorage() : previewLink ? globalThis.sessionStorage : undefined);
if (previewLink) store.setDemo(true);
let date = store.getState().demo ? DEMO_DATE : todayKey();
const routes = ['home','workouts','nutrition','progress','alfred','profile','steps','calories'];
const primary = ['home','workouts','nutrition','progress','alfred'];
const routeFromURL = () => routes.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
let route=routeFromURL(), previousRoute='home', range=7, point=null, graphMetric='steps', exerciseId='lat-raise', workoutId=null;
const main = document.querySelector('#main');
const header = document.querySelector('#header');
const tabs = document.querySelector('#tab-bar');
const sheet = document.querySelector('#sheet');
const feedback = document.querySelector('#feedback');
const tabNames = {home:['Home','home'],workouts:['Workouts','dumbbell'],nutrition:['Nutrition','bowl'],progress:['Progress','chart'],alfred:['Alfred','sparkles'],profile:['Profile','user']};
let feedbackTimer, healthRequest = 0;

if (capture) document.querySelector('#device-status').innerHTML = `<span>10:24</span><span>${icon('signal',17)}${icon('wifi',16)} <strong class="capture-battery">100</strong></span>`;
const context = () => ({store,state:store.getState(),date,capture,day:store.day(date),route,range,point,graphMetric,exerciseId,workoutId,formatNumber,esc,icon,ring,week,card,render});
function updateClocks() {
  for (const node of main.querySelectorAll('[data-countdown],[data-elapsed]')) {
    const countingDown = node.hasAttribute('data-countdown');
    const end = Number(countingDown ? node.dataset.countdown : node.dataset.elapsed);
    const seconds = Math.max(0,Math.floor((countingDown ? end-Date.now()+999 : Date.now()-end)/1000));
    const tick = [Math.floor(seconds/60),String(seconds%60).padStart(2,'0')].join(':');
    if (node.textContent!==tick) node.textContent=tick;
  }
}
function render() {
  const ctx=context();
  const selected=['steps','calories'].includes(route) ? 'home' : route;
  header.innerHTML=`<button class="brand" data-action="route" data-route="home" aria-label="Atlas home">atlas.os</button>
    ${ctx.state.demo&&!capture ? '<span class="demo-flag">Demo data</span>' : ''}<div class="header-actions">
    <button class="icon-button" data-action="notifications" aria-label="Notifications">${icon('bell',19)}</button>
    <button class="icon-button" data-action="route" data-route="profile" aria-label="Settings">${icon('gear',20)}</button></div>`;
  tabs.innerHTML=(route==='profile' ? [...primary.slice(0,4),'profile'] : primary).map(tab=>{
    const [label,symbol]=tabNames[tab];
    return `<button class="tab-button" data-action="route" data-route="${tab}" ${selected===tab?'aria-current="page"':''}>${icon(symbol,19)}<span>${label}</span></button>`;
  }).join('');
  main.dataset.screen=route;
  main.innerHTML=route==='alfred'?renderAlfred(ctx):route==='workouts'?workoutView(ctx):route==='progress'?progressView(ctx):renderReference(route,ctx);
  if (ctx.state.storageError) main.insertAdjacentHTML('afterbegin',`<p class="empty-note" role="alert">Atlas could not read saved data. ${esc(ctx.state.storageError)}</p>`);
  updateClocks();
}
function go(next) {
  if (!routes.includes(next)||next===route) return;
  previousRoute=route;
  route=next;
  workoutId=null;
  history.pushState({from:previousRoute},'',`#${next}`);
  render();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}
addEventListener('popstate',()=>{
  route=routeFromURL();
  previousRoute=history.state?.from??'home';
  workoutId=null;
  render();
});
function notify(message) {
  feedback.textContent=message;
  clearTimeout(feedbackTimer);
  feedbackTimer=setTimeout(()=>{feedback.textContent='';},3000);
}
function openSheet(info, focus) {
  if (!info) return;
  sheet.innerHTML=`<div class="sheet-head"><h2 id="sheet-title">${esc(info.title)}</h2><button class="icon-button" data-action="close-sheet" aria-label="Close">${icon('x',17)}</button></div>${info.body}`;
  if (!sheet.open) sheet.showModal();
  if (focus) sheet.querySelector(`[name="${CSS.escape(focus)}"]`)?.focus();
}
function optionSheet(action, payload, ctx) {
  if (action==='energy-info') return {title:'About calorie burn',body:'<p class="empty-note">Calorie intake comes from meals. Burn comes from your Apple Health data or activity entries, and is shown separately. These measurements may be estimates.</p>'};
  if (action==='activity-details') {
    const steps=ctx.day.hourlySteps;
    const index=steps?.some(value=>value!=null)?steps.indexOf(Math.max(...steps.map(value=>value??0))):null;
    const hour=value=>new Date(2025,0,1,value).toLocaleTimeString('en-US',{hour:'numeric'});
    return {title:'Most active hour',body:`<p>${index==null?'Hourly steps become available after syncing supported Apple Health samples.':hour(index)+' – '+hour(index+1)+' · '+formatNumber(steps[index])+' steps'}</p>`};
  }
  if (action==='nutrient-detail') {
    const key=payload.nutrient;
    const label={protein:'Protein',carbs:'Carbs',fat:'Fats'}[key]??'Nutrient';
    return {title:label,body:`<div class="stack"><p>${ctx.day[key]==null?'No servings logged':formatNumber(ctx.day[key])+' g logged'}${ctx.state.goals[key]? ' · '+formatNumber(ctx.state.goals[key])+' g goal':''}</p><button data-action="add-meal" class="action-button">Log meal</button></div>`};
  }
  return dialogFor(action,payload,ctx);
}
function exportData() {
  const backup=store.exportData();
  if (native) { globalThis.webkit.messageHandlers.atlasNative.postMessage({action:'export',backup}); return; }
  const url=URL.createObjectURL(new Blob([backup],{type:'application/json'}));
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=`atlas-${date}.json`;
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function dispatch(button) {
  const payload=button.dataset;
  const {action,id}=payload;
  const ctx=context();
  if (action.startsWith('alfred-')) { await handleAlfredAction(action,button,ctx); return; }
  if (action==='route') { if (sheet.open) sheet.close(); go(payload.route); return; }
  if (action==='back') { go(previousRoute==='steps'||previousRoute==='calories'? 'home' : previousRoute); return; }
  if (action==='close-sheet') { sheet.close(); return; }
  if (action==='select-day'||action==='shift-day') {
    date=action==='select-day'?payload.date:shiftDate(date,Number(payload.offset));
    point=null;
    render();
    return;
  }
  if (action==='start-workout') {
    store.startWorkout(date,id||null);
    if (route==='workouts') render(); else go('workouts');
    return;
  }
  if (action==='view-workout'||action==='workout-history') { workoutId=id??null; render(); return; }
  if (action==='finish-workout') { store.finishWorkout(); render(); notify('Workout saved'); return; }
  if (action==='undo-set') { store.undoSet(ctx.state.activeWorkout.sets.at(-1).id); render(); return; }
  if (action==='toggle-daily') {
    const key=payload.key==='water'?'hydration':payload.key;
    store.toggleDaily(date,key,button.getAttribute("aria-pressed")==="true");
    const checked=Boolean(store.day(date).checklist[key]);
    button.setAttribute('aria-pressed',String(checked));
    button.innerHTML=checked?icon('check-circle',15):'<span></span>';
    return;
  }
  if (action==='chart-range'||action==='chart-point') {
    if (action==='chart-range') { range=Number(payload.value);point=null; } else point=Number(payload.value);
    render();return;
  }
  if (action==='save-meal-template') {
    const entry=ctx.day.meals.find(meal=>meal.id===id);
    if (!entry) throw new Error('Meal not found.');
    store.saveMeal(entry);
    notify('Meal template saved');return;
  }
  if (action==='export-data') { exportData();return; }
  if (action==='switch-demo') {
    if (previewLink) { location.replace(location.pathname+location.hash); return; }
    store.setDemo(!ctx.state.demo);
    date=ctx.state.demo?todayKey():DEMO_DATE;
    sheet.close();
    render();
    return;
  }
  if (action==='sync-health') {
    if (!native||ctx.state.demo) throw new Error('Apple Health sync requires live mode in the iOS app.');
    globalThis.webkit.messageHandlers.atlasNative.postMessage({action:'health',date,requestId:++healthRequest});
    notify('Requesting Apple Health data…');
    return;
  }
  if (action==='remove-health') {
    healthRequest++;
    store.clearHealthData();
    sheet.close();
    render();
    notify('Imported Health data removed');
    return;
  }
  openSheet(optionSheet(action,payload,ctx),payload.focus);
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  dispatch(button).catch(error=>notify(error.message || 'That action could not be completed.'));
});
document.addEventListener('change', event=>{
  if (event.target.dataset.change==='chart-metric') { graphMetric=event.target.value;point=null;render(); }
  if (event.target.dataset.change==='chart-exercise') { exerciseId=event.target.value;point=null;render(); }
});
document.addEventListener('input', event=>{
  if (event.target.dataset.input==='food-search') sheet.querySelector('[data-food-results]').innerHTML=foodResults(store,event.target.value.slice(0,160));
  if (event.target.dataset.input==='exercise-search') sheet.querySelector('[data-exercise-results]').innerHTML=exerciseResults(store.getState(),event.target.value);
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const submit=form.querySelector('button[type=submit]');
  if (submit) submit.disabled=true;
  try {
    if (form.dataset.form==='alfred') { await handleAlfredSubmit(form,context()); return; }
    if (!await submitAtlas(form,context())) return;
    if (['clear','import'].includes(form.dataset.form)) healthRequest++;
    sheet.close();
    render();
    notify('Saved');
  } catch (error) {
    const alert=form.querySelector('[role=alert]');
    if (alert) { alert.hidden=false;alert.textContent=error.message; }
    else notify(error.message);
  } finally { if (submit) submit.disabled=false; }
});
sheet.addEventListener('click',event=>{if(event.target===sheet)sheet.close();});
globalThis.atlasNativeResult=result=>{
  try {
    if (result.action==='health' && result.requestId!==healthRequest) return;
    if (result.message) notify(result.message);
    if (result.action==='health'&&result.date&& !store.getState().demo &&
        (Object.keys(result.activity??{}).length || Object.keys(result.recovery??{}).length)) {
      store.syncHealth(result.date,result.activity??{},result.recovery??{});
      if (sheet.open) sheet.close();
      render();
    }
  } catch (error) { notify(error.message); }
};
setInterval(updateClocks,250);
render();

if (!native && !capture && /^https?:$/.test(location.protocol)) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('./service-worker.js', document.baseURI)).catch(() => {});
  }

  const viewport = window.visualViewport;
  function adjustForKeyboard() {
    const root = document.documentElement;
    const field = document.activeElement;
    const editing = field?.matches('textarea, input:not([type=checkbox]):not([type=file]), [contenteditable=true]');
    const keyboard = viewport && editing && viewport.scale === 1
      ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
    root.classList.toggle('atlas-keyboard', keyboard > 100);
    root.style.setProperty('--atlas-keyboard', keyboard > 100 ? keyboard + 'px' : '0px');
    root.style.setProperty('--atlas-visible-height', viewport?.height ? viewport.height + 'px' : '100dvh');
  }
  viewport?.addEventListener('resize', adjustForKeyboard);
  viewport?.addEventListener('scroll', adjustForKeyboard);
  document.addEventListener('focusin', adjustForKeyboard);
  document.addEventListener('focusout', () => requestAnimationFrame(adjustForKeyboard));
}

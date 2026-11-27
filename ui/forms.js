import { esc, icon } from './design.js';

const text = (name, label, value='', extra='') => `<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
const num = (name,label,value,extra='') => text(name,label,value,`type="number" ${/\bmin=/.test(extra)?"":'min="0"'} ${/\bstep=/.test(extra)?"":'step="any"'} inputmode="decimal" ${extra}`);
const checkbox = (name,label,checked) => `<label class="check-label wide"><input name="${name}" type="checkbox" ${checked?'checked':''}>${label}</label>`;
const options = (name,label,values,selected,extra='') => `<label>${label}<select name="${name}" ${extra}>${values.map(([key,value])=>`<option value="${esc(key)}" ${key===selected?'selected':''}>${esc(value)}</option>`).join('')}</select></label>`;
const choose = (action,label,data='') => `<button type="button" class="action-button" data-action="${action}" ${data}>${label}</button>`;
const form = (kind,fields,button='Save',extra='') => `<form class="form-grid" data-form="${kind}" ${extra}>${fields}<p class="error-text wide" role="alert" hidden></p><div class="button-row wide"><button class="action-button primary" type="submit">${button}</button>${choose('close-sheet','Cancel')}</div></form>`;
const factors = {distance:1.609344, water:29.5735296, weight:1/2.2046226218};
const convert = (key, value, metric) => value == null ? null : Math.round(value*(metric?factors[key]??1:1)*100)/100;
const toBase = (key,value,metric) => value == null ? null : value/(metric?factors[key]??1:1);
const read = (data,key)=>data.get(key)==='' || data.get(key)==null ? null : Number(data.get(key));
const names = {steps:'Steps',calories:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)',sleep:'Sleep (hours)',distance:'Distance',activeEnergy:'Active energy (kcal)',restingEnergy:'Resting energy (kcal)',movementEnergy:'Other movement energy (kcal)',restingHR:'Resting heart rate (bpm)',hrv:'Heart rate variability (ms)',fatigue:'Fatigue (1–5)'};
const macroFields = ['calories','protein','carbs','fat'];
const activityFields = ['steps','distance','activeEnergy','restingEnergy','movementEnergy'];
const recoveryFields = ['sleep','restingHR','hrv','fatigue'];
const activityValue = (day,key)=>day.sources[key]==='manual'?day[key]:null;
const mealFields = (entry={}) => text('name','Name',entry.name,'required maxlength="160"')
  +options('category','Meal',['Breakfast','Lunch','Dinner','Snack'].map(x=>[x,x]),entry.category??'Snack')
  +num('servings','Servings',entry.servings??1,'required min="0.01"')
  +macroFields.map(key=>num(key,names[key],entry[key],'required')).join('');
const yieldForm = (kind,body,title) => ({title,body:form(kind,body)});
export function dialogFor(action, payload, context) {
  const {date,store,state,day}=context;
  const {id,setting}=payload;
  const metric=state.settings.units==='metric';
  const weightUnit=metric?'kg':'lb';
  const waterUnit=metric?'mL':'fl oz';
  if (action==='edit-daily') {
    const key=payload.field;
    if (['water','hydration'].includes(key)) return dialogFor('log-water',payload,context);
    if (['sleep','fatigue','hrv','restingHR','restDay'].includes(key)) return dialogFor('log-recovery',payload,context);
    if (['nutrition','calories','protein','carbs','fat'].includes(key)) return dialogFor('add-meal',payload,context);
    return dialogFor('log-activity',payload,context);
  }
  if (action==='profile-setting') {
    if (setting==='goals') return dialogFor('edit-goals',payload,context);
    if (setting==='sleep') return dialogFor('log-recovery',payload,context);
    if (setting==='nutrition') return dialogFor('food-library',payload,context);
    if (setting==='health') return {title:'Health integrations',body:`<div class="stack"><p class="empty-note">${globalThis.webkit?.messageHandlers?.atlasNative?'Atlas can request read access to Apple Health and sync the selected date. Missing samples stay blank.':'Apple Health sync is available through the iOS app. You can log activity and recovery here.'}</p><div class="button-row">${globalThis.webkit?.messageHandlers?.atlasNative?choose('sync-health','Sync Apple Health'):''}${choose('log-activity','Log activity')}${choose('log-recovery','Log recovery')}${state.settings.health?choose('remove-health','Disconnect and remove synced records'):''}</div></div>`};
    if (setting==='notifications') return dialogFor('notifications',payload,context);
    return dialogFor('privacy',payload,context);
  }
  if (action==='log-activity') return yieldForm('activity',activityFields.map(key=>num(key,names[key]+(key==='distance'?(metric?' (km)':' (mi)'):''),convert(key,activityValue(day,key),metric),key==='steps'?'step="1"':'')).join(''),'Log activity');
  if (action==='log-recovery') return yieldForm('recovery',recoveryFields.map(key=>num(key,names[key],activityValue(day,key),key==='fatigue'?'min="1" max="5" step="1"':'')).join('')+checkbox('restDay','Rest day',day.restDay),'Log recovery');
  if (action==='log-water') return yieldForm('water',num('water',`Hydration total (${waterUnit})`,convert('water',day.water,metric),'required'),'Log hydration');
  if (action==='log-weight') return yieldForm('weight',num('weight',`Weight (${weightUnit})`,convert('weight',day.weight,metric),'required min="0.01"'),'Log weight');
  if (action==='edit-goals') return yieldForm('goals',Object.entries(state.goals).map(([key,value])=>num(key,names[key]??`Hydration (${waterUnit})`,convert(key,value,metric),key==='steps'?'step="1"':'')).join(''),'Edit goals');
  if (action==='edit-profile') return yieldForm('profile',text('name','Name',state.profile.name,'maxlength="160"')+text('handle','Username',state.profile.handle,'maxlength="160"')+text('location','Location',state.profile.location,'maxlength="160"')+'<label>Photo<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"></label>'+checkbox('removeAvatar','Remove current photo',false)+options('units','Units',[['imperial','Imperial'],['metric','Metric']],state.settings.units),'Edit profile');
  if (action==='notifications') return {title:'Notifications',body:form('notifications',
    `<p class="empty-note wide">${globalThis.webkit?.messageHandlers?.atlasNative?'Allow local notifications to schedule daily workout and meal reminders.':'Reminder preferences are saved on this device. Scheduled notifications require the iOS app.'}</p>`
    +checkbox('notifications','Allow reminders',state.settings.notifications)+checkbox('workoutReminders','Workout reminder at 5 PM',state.settings.workoutReminders)+checkbox('mealReminders','Meal reminder at noon',state.settings.mealReminders))};
  if (action==='privacy') return {title:'Privacy & account',body:`<div class="stack"><p class="empty-note">Atlas keeps logs on this device. Your data is shared with Alfred only with the consent you grant.</p><div class="button-row">
    ${choose('export-data','Export data')}${choose('import-data','Import backup')}${choose('confirm-clear','Clear data')}${choose('switch-demo',state.demo?'Exit demo':'Open demo')}</div>
    ${form('privacy',checkbox('alfredConsent','Let Alfred use my Atlas logs',state.settings.alfredConsent)+(document.querySelector('meta[name=atlas-deployment]')?'':checkbox('alfredRemoteConsent','Allow Alfred to send selected summaries to the configured AI service',state.settings.alfredRemoteConsent)))}</div>`};
  if (action==='import-data') return {title:'Import backup',body:form('import','<p class="empty-note wide">Import replaces records in the current data mode.</p><label class="wide">Atlas backup<input type="file" accept=".json,application/json" name="backup" required></label>','Replace from backup')};
  if (action==='confirm-clear') return {title:'Clear Atlas data',body:form('clear','<p class="empty-note wide">Clear records and settings from the current data mode. Export a backup first if you want to restore them later.</p>','Clear data')};
  if (action==='add-meal'||action==='edit-meal') {
    const item=day.meals.find(entry=>entry.id===id);
    return {title:item?'Edit meal':'Log meal',body:form('meal',mealFields(item),'Save meal',`data-id="${esc(item?.id)}"`)+`<div class="button-row" style="margin-top:10px">${item?choose('save-meal-template','Save as template',`data-id="${esc(item.id)}"`)+choose('confirm-delete-meal','Delete meal',`data-id="${esc(item.id)}"`):choose('food-library','Find saved food or meal')}</div>`};
  }
  if (action==='confirm-delete-meal') return {title:'Delete meal',body:form('delete-meal','<p class="empty-note wide">Remove this meal from your selected day?</p>','Delete meal',`data-id="${esc(id)}"`)};
  if (action==='food-library') return {title:'Food and meal library',body:`<div class="stack"><label>Search your foods <input type="search" data-input="food-search"></label>
    <div data-food-results>${foodResults(store,'')}</div>
    <h3>Saved meals</h3>${state.savedMeals.map(item=>choose('use-saved-meal',esc(item.name),`data-id="${esc(item.id)}"`)).join('')||'<p class="empty-note">Save a logged meal to reuse it here.</p>'}
    <div class="button-row">${choose('new-food','Create custom food')}${choose('add-meal','Log a meal manually')}</div></div>`};
  if (action==='use-food'||action==='use-saved-meal') {
    const entry=(action==='use-food'?state.foods:state.savedMeals).find(item=>item.id===id);
    return {title:'Log from library',body:form('meal',mealFields(entry),'Save meal')};
  }
  if (action==='new-food') return {title:'Create custom food',body:form('food',mealFields()+text('servingLabel','Serving description','1 serving','required maxlength="160"'),'Save food')};
  if (action==='exercise-library') return {title:'Exercise library',body:`<div class="stack"><label>Search exercises <input type="search" data-input="exercise-search"></label>
    <div data-exercise-results>${exerciseResults(state,'')}</div>${choose('new-exercise','Create exercise')}</div>`};
  if (action==='new-exercise') return yieldForm('exercise',text('name','Exercise name','','required maxlength="160"')+text('muscle','Muscle group','','required maxlength="160"'),'Create exercise');
  if (action==='edit-routine') {
    const routine=state.routines.find(item=>item.id===id);
    return {title:routine?'Edit routine':'Create routine',body:form('routine',text('name','Routine name',routine?.name,'required maxlength="160"')+text('subtitle','Focus',routine?.subtitle,'maxlength="160"')+options('exerciseIds','Exercises',state.exercises.map(item=>[item.id,item.name]),null,'multiple required').replace(/<option value="([\w-]+)" /g,(match,key)=>match+(routine?.exerciseIds.includes(key)?'selected ':'')),'Save routine',`data-id="${esc(routine?.id)}"`)};
  }
  if (action==='log-set') {
    const list = state.exercises.map(item=>[item.id,item.name]);
    return yieldForm('set',options('exerciseId','Exercise',list,id??state.activeWorkout?.exerciseIds[0])+num('weight',`Weight (${weightUnit})`,0,'required')+num('reps','Reps',null,'required min="1" step="1"')+num('rir','Reps in reserve',null,'step="1"'),'Log set');
  }
  if (action==='start-rest') return yieldForm('rest',num('seconds','Rest (seconds)',90,'required step="1" max="3600"'),'Rest timer');
  if (action==='cancel-workout') return {title:'Discard workout',body:form('discard','<p class="empty-note wide">Discard this active session and its logged sets?</p>','Discard workout')};
  return null;
}
export function foodResults(store,query) {
  return store.searchFoods(query).map(item=>`<button class="list-row" data-action="use-food" data-id="${esc(item.id)}"><span>${esc(item.name)} <small>${esc(item.servingLabel)}</small></span>${icon('chevron',15)}</button>`).join('')||'<p class="empty-note">No saved foods match.</p>';
}
export function exerciseResults(state,query) {
  const search=query.trim().toLocaleLowerCase();
  return state.exercises.filter(item=>`${item.name} ${item.muscle}`.toLocaleLowerCase().includes(search)).map(item=>`<div class="list-row"><span>${esc(item.name)}</span><small>${esc(item.muscle)}</small></div>`).join('')||'<p class="empty-note">No exercises match.</p>';
}
function imageData(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>330000) throw new Error('Choose a PNG, JPEG, or WebP photo under 330 KB.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(new Error('The photo could not be read.'));
    reader.readAsDataURL(file);
  });
}
export async function submitAtlas(formElement, context) {
  const {date,store,state,day}=context;
  const data=new FormData(formElement);
  const action=formElement.dataset.form;
  const id=formElement.dataset.id;
  const metric=state.settings.units==='metric';
  const val=key=>read(data,key);
  const values = fields => Object.fromEntries(fields.map(key=>[key,toBase(key,val(key),metric)]));
  const meal = ()=>({name:data.get('name'),category:data.get('category'),servings:val('servings'),...values(macroFields)});
  if (action==='activity') store.logActivity(date,values(activityFields));
  else if (action==='recovery') store.logRecovery(date,{...values(recoveryFields),restDay:data.has('restDay')});
  else if (action==='water') store.logWater(date,toBase('water',val('water'),metric)-(day.water??0));
  else if (action==='weight') store.logWeight(date,toBase('weight',val('weight'),metric));
  else if (action==='goals') store.updateGoals(values(Object.keys(state.goals)));
  else if (action==='profile') {
    const avatar=data.get('avatar');
    const fields={name:data.get('name'),handle:data.get('handle'),location:data.get('location')};
    if (avatar?.size) fields.avatar=await imageData(avatar);
    else if (data.has('removeAvatar')) fields.avatar='';
    store.updateProfile(fields);
    store.updateSettings({units:data.get('units')});
  } else if (action==='privacy') store.updateSettings({alfredConsent:data.has('alfredConsent'),alfredRemoteConsent:data.has('alfredRemoteConsent')});
  else if (action==='notifications') {
    const preferences={notifications:data.has('notifications'),workoutReminders:data.has('workoutReminders'),mealReminders:data.has('mealReminders')};
    store.updateSettings(preferences);
    globalThis.webkit?.messageHandlers?.atlasNative?.postMessage({action:'notifications',...preferences});
  } else if (action==='meal') {
    if (id) store.updateMeal(date,id,meal()); else store.logMeal(date,meal());
  } else if (action==='delete-meal') store.deleteMeal(date,id);
  else if (action==='food') store.saveFood({...meal(),servingLabel:data.get('servingLabel')});
  else if (action==='exercise') store.saveExercise({name:data.get('name'),muscle:data.get('muscle')});
  else if (action==='routine') store.saveRoutine({id:id||undefined,name:data.get('name'),subtitle:data.get('subtitle'),exerciseIds:data.getAll('exerciseIds')});
  else if (action==='set') store.logSet(data.get('exerciseId'),{weight:toBase('weight',val('weight'),metric),reps:val('reps'),rir:val('rir')});
  else if (action==='rest') store.setRest(val('seconds'));
  else if (action==='discard') store.cancelWorkout();
  else if (action==='import') {
    const file=data.get('backup');
    if (!file?.size||file.size>10000000) throw new Error('Choose an Atlas backup under 10 MB.');
    store.importData(await file.text());
  } else if (action==='clear') store.clearData();
  else return false;
  return true;
}

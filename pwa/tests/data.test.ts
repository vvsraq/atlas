import test from 'node:test'
import assert from 'node:assert/strict'
import {demoDay, emptyJournal, initialState, daysOfWeek, loadState, mealTotals, removeEntry, saveEntry, storageKey, summarize} from '../src/data.ts'

test('demo journal matches reference totals and is isolated from a new journal',()=>{
  const state=initialState()
  assert.deepEqual(mealTotals(state.sample.meals),{calories:2340,protein:165,carbs:290,fat:60})
  assert.deepEqual(state.personal,emptyJournal())
})
test('meal upsert, totals, deletion, and storage round-trip',()=>{
  const state=initialState()
  const meal={id:'test',day:demoDay,name:'Test meal',calories:120}
  state.personal.meals=saveEntry(state.personal.meals,meal)
  state.personal.meals=saveEntry(state.personal.meals,{...meal,calories:140})
  const restored=loadState({getItem:key=>key===storageKey?JSON.stringify(state):null})
  assert.equal(restored.personal.meals.length,1)
  assert.equal(mealTotals(restored.personal.meals).calories,140)
  assert.deepEqual(removeEntry(restored.personal.meals,meal.id),[])
})
test('handles missing or unreadable storage',()=>{
  assert.deepEqual(loadState({getItem:()=>null}),initialState())
  assert.deepEqual(loadState({getItem:()=>'{'}),initialState())
  assert.deepEqual(loadState({getItem:()=>{throw new Error('denied')}}),initialState())
})
test('builds the dates from Sunday through Saturday across month changes',()=>{
  assert.deepEqual(daysOfWeek('2025-12-01'),['2025-11-30','2025-12-01','2025-12-02','2025-12-03','2025-12-04','2025-12-05','2025-12-06'])
})
test('Alfred reports recorded hydration and calories and handles missing entries',()=>{
  const journal=emptyJournal()
  assert.match(summarize(journal,demoDay,'My nutrition'),/no meals recorded/)
  assert.match(summarize(journal,demoDay,'How much water did I log?'),/no hydration/)
  journal.days[demoDay]={sleep:7.75,water:.25}
  journal.meals=[{id:'meal-1',name:'Test meal',day:demoDay,calories:120,protein:8}]
  assert.match(summarize(journal,demoDay,'How much hydration did I log?'),/0\.25 gallons/)
  assert.match(summarize(journal,demoDay,'How much sleep?'),/7\.75 hours/)
  assert.match(summarize(journal,demoDay,'How many calories did I log?'),/120 recorded kcal/)
  assert.match(summarize(journal,demoDay,'How much protein?'),/8 g/)
})

import test from "node:test";
import assert from "node:assert/strict";
import { createStore, DEMO_DATE, memoryStorage, shiftDate, startOfWeek, todayKey } from "../core/store.js";

const DATE = "2026-11-26";

test("calendar helpers preserve local dates and reject impossible values", () => {
  assert.equal(todayKey(new Date(2026, 10, 26, 23, 59)), DATE);
  assert.equal(startOfWeek(DATE), "2026-11-22");
  assert.equal(shiftDate("2024-02-28", 1), "2024-02-29");
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDate("2026-03-08", 1), "2026-03-09");
  assert.throws(() => shiftDate("2026-02-29", 1), /real calendar date/);
});

test("new accounts begin without health data or prescriptive goals", () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(Object.values(store.getState().goals), Array(7).fill(null));
  assert.equal(store.day(DATE).calories, null);
  assert.equal(store.day(DATE).steps, null);
  assert.equal(store.context(DATE), null);
});

test("meal servings, edits, food search, and backup data share one nutrition model", () => {
  const store = createStore(memoryStorage());
  const food = { name: "Egg toast", category: "Breakfast", calories: 250, protein: 15, carbs: 24, fat: 11 };
  store.saveFood({ ...food, servingLabel: "1 slice" });
  assert.equal(store.searchFoods(" TOAST ")[0].servingLabel, "1 slice");
  const breakfast = store.logMeal(DATE, { ...food, servings: 1.5 });
  store.logMeal(DATE, { name: "Fruit", calories: 80, carbs: 20 });
  assert.equal(store.day(DATE).calories, 455);
  assert.equal(store.day(DATE).protein, 22.5);
  assert.equal(store.analytics(DATE).totals.carbs, 56);
  store.updateMeal(DATE, breakfast, { servings: 2 });
  assert.equal(store.day(DATE).calories, 580);
  store.deleteMeal(DATE, breakfast);
  assert.equal(store.day(DATE).calories, 80);
  const restored = createStore(memoryStorage());
  restored.importData(store.exportData());
  assert.equal(restored.day(DATE).calories, 80);
  assert.equal(restored.searchFoods("Egg").length, 1);
});

test("manual activity overrides health imports without adding them twice", () => {
  const store = createStore(memoryStorage());
  store.logActivity(DATE, { steps: 300, distance: 0.1 }, "health");
  store.logActivity(DATE, { steps: 0 });
  assert.equal(store.day(DATE).steps, 0);
  assert.equal(store.day(DATE).sources.steps, "manual");
  assert.equal(store.day(DATE).distance, 0.1);
  store.logActivity(DATE, { steps: null });
  assert.equal(store.day(DATE).steps, 300);
  assert.equal(store.day(DATE).sources.steps, "health");
  assert.throws(() => store.logActivity(DATE, { steps: 42.2 }), RangeError);
  assert.throws(() => store.logActivity(DATE, { hourlyEnergy: [100, 80] }), /increase/);
  assert.equal(store.day(DATE).hourlyEnergy, null);
  store.logActivity(DATE, { distance: 2 });
  store.clearHealthData();
  assert.equal(store.day(DATE).steps, null);
  assert.equal(store.day(DATE).distance, 2);
});

test("recovery estimates require logged inputs and report their basis", () => {
  const store = createStore(memoryStorage());
  store.logRecovery(DATE, { sleep: 7, fatigue: 3, restingHR: 57, hrv: 30 });
  assert.equal(store.day(DATE).readiness, null);
  store.updateGoals({ sleep: 8 });
  const estimate = store.day(DATE).readiness;
  assert.equal(estimate.kind, "estimate");
  assert.equal(estimate.score, 69);
  assert.match(estimate.basis, /reported fatigue/);
  assert.equal(store.analytics(DATE).averages.restingHR, 57);
});

test("an active workout can resume across loads with sets and rest time intact", () => {
  const storage = memoryStorage();
  const first = createStore(storage);
  const exerciseId = first.saveExercise({ name: "Calf raise", muscle: "Calves" });
  const routineId = first.saveRoutine({ name: "Leg day", subtitle: "Lower body", exerciseIds: [exerciseId] });
  const session = first.startWorkout(DATE, routineId);
  const setId = first.logSet(exerciseId, { weight: 135, reps: 8, rir: 1 });
  const restUntil = first.setRest(90);
  const restarted = createStore(storage);
  assert.equal(restarted.getState().activeWorkout.id, session);
  assert.equal(restarted.getState().activeWorkout.sets[0].id, setId);
  assert.equal(restarted.getState().activeWorkout.restUntil, restUntil);
  assert.equal(restarted.startWorkout(shiftDate(DATE, 1)), session);
  restarted.logSet(exerciseId, { weight: 140, reps: 7 });
  restarted.finishWorkout();
  assert.equal(restarted.getState().activeWorkout, null);
  assert.equal(restarted.day(DATE).workouts[0].sets.length, 2);
  assert.equal(restarted.analytics(DATE).records[0].weight, 140);
  assert.equal(restarted.analytics(DATE).consistency.workoutDays, 1);
});

test("live and demo logs, chat history, and goals remain separate", () => {
  const storage = memoryStorage();
  const store = createStore(storage);
  store.logActivity(DEMO_DATE, { steps: 8 });
  store.setDemo(true);
  assert.equal(store.day().calories, 1900);
  assert.equal(store.day().steps, 8000);
  assert.equal(store.day().hourlySteps.reduce((sum, value) => sum + value, 0), 8000);
  assert.equal(store.day().hourlySteps[15], 600);
  assert.equal(store.day().hourlyEnergy[23], 1820);
  assert.equal(store.analytics().totals.steps, 53150);
  assert.equal(store.getState().chats.length, 3);
  const demoBackup = store.exportData();
  store.setDemo(false);
  assert.equal(store.day(DEMO_DATE).steps, 8);
  assert.equal(store.getState().chats.length, 0);
  assert.throws(() => store.importData(demoBackup), /match this Atlas data mode/);
  assert.equal(createStore(storage).getState().demo, false);
});

test("Alfred data access honors consent and sensitive permissions require reapproval on import", () => {
  const store = createStore(memoryStorage());
  store.updateSettings({ alfredRemoteConsent: true });
  assert.equal(store.getState().settings.alfredRemoteConsent, false);
  store.updateSettings({ alfredConsent: true, alfredRemoteConsent: true, health: true });
  store.updateProfile({ name: "Private name" });
  store.logRecovery(DATE, { sleep: 8 });
  assert.equal(store.context(DATE).today.sleep, 8);
  assert.equal(Object.hasOwn(store.context(DATE), "profile"), false);
  store.importData(store.exportData());
  assert.equal(store.getState().settings.health, false);
  assert.equal(store.getState().settings.alfredRemoteConsent, false);
  store.updateSettings({ alfredConsent: false });
  assert.equal(store.context(DATE), null);
});

test("invalid backups, duplicate IDs, and interrupted writes preserve existing data", () => {
  const storage = memoryStorage();
  const store = createStore(storage);
  store.logWeight(DATE, 170);
  store.logMeal(DATE, { id: "meal", name: "Breakfast", calories: 200 });
  assert.throws(() => store.logMeal(DATE, { id: "meal", name: "Duplicate", calories: 240 }), /already logged/);
  const invalid = JSON.parse(store.exportData());
  invalid.data.days[DATE].weight = -500;
  assert.throws(() => store.importData(JSON.stringify(invalid)), RangeError);
  storage.setItem = () => { throw new Error("Storage quota exceeded"); };
  assert.throws(() => store.logWeight(DATE, 175), /quota/);
  assert.equal(store.day(DATE).weight, 170);
  assert.equal(store.day(DATE).calories, 200);
});

test("interleaved stores reload before writes to avoid discarding other changes", () => {
  const storage = memoryStorage();
  const first = createStore(storage);
  const second = createStore(storage);
  first.logWater(DATE, 16);
  second.logWeight(DATE, 160);
  first.toggleDaily(DATE, "hydration");
  assert.equal(first.day(DATE).water, 16);
  assert.equal(first.day(DATE).weight, 160);
  assert.equal(first.day(DATE).checklist.hydration, true);
});

test("Health sync commits together and preserves unavailable hourly samples", () => {
  const store = createStore(memoryStorage());
  assert.throws(() => store.syncHealth(DATE, { steps: 25 }, { fatigue: 99 }), RangeError);
  assert.equal(store.day(DATE).steps, null);
  store.syncHealth(DATE, { steps: 25, hourlySteps: [null, 25] }, { sleep: 8 });
  assert.equal(store.getState().settings.health, true);
  assert.deepEqual(store.day(DATE).hourlySteps, [null, 25]);
  assert.equal(store.day(DATE).sleep, 8);
  assert.equal(store.day(DATE).sources.sleep, "health");
});

test("a manually unchecked goal can override automatic completion", () => {
  const store = createStore(memoryStorage());
  store.toggleDaily(DATE, "steps", true);
  assert.equal(store.day(DATE).checklist.steps, false);
  store.toggleDaily(DATE, "steps", false);
  assert.equal(store.day(DATE).checklist.steps, true);
});

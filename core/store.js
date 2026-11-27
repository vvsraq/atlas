const STORAGE_KEY = "atlas.data.v1";
const VERSION = 1;
export const DEMO_DATE = "2025-11-25";
const MEASURES = ["calories", "protein", "carbs", "fat"];
const GOALS = [...MEASURES, "steps", "sleep", "water"];
const CHECKLIST = ["workout", "steps", "nutrition", "sleep", "hydration"];
const ACTIVITY = {
  steps: { integer: true, max: 1_000_000 },
  distance: { max: 1_000 },
  activeEnergy: { max: 100_000 },
  restingEnergy: { max: 100_000 },
  movementEnergy: { max: 100_000 },
};
const RECOVERY = {
  sleep: { max: 24 },
  restingHR: { max: 350 },
  hrv: { max: 1_000 },
  fatigue: { integer: true, min: 1, max: 5 },
};
const METRICS = [...MEASURES, ...Object.keys(ACTIVITY), ...Object.keys(RECOVERY), "water", "weight"];

const EXERCISES = [
  ["lat-raise", "Unilateral lateral raise", "Shoulders"],
  ["reverse-fly", "Unilateral reverse cable fly", "Shoulders"],
  ["shoulder-press", "Smith shoulder press", "Shoulders"],
  ["close-row", "Close-grip row", "Back"],
  ["pulldown", "Lat pulldown", "Back"],
  ["neutral-press", "Neutral-grip press", "Chest"],
  ["wide-press", "Wide-grip press", "Chest"],
  ["chest-fly", "Chest fly", "Chest"],
  ["upper-row", "Upper-back row", "Back"],
  ["rdl", "Smith Romanian deadlift", "Hamstrings"],
  ["leg-extension", "Unilateral leg extension", "Quadriceps"],
  ["leg-curl", "Seated leg curl", "Hamstrings"],
  ["hip-thrust", "Machine hip thrust", "Glutes"],
  ["hip-abduction", "Hip abduction", "Glutes"],
  ["calf-raise", "Calf extension", "Calves"],
  ["tricep-extension", "Triceps extension", "Triceps"],
  ["jm-press", "Smith JM press", "Triceps"],
  ["preacher-curl", "Preacher curl", "Biceps"],
  ["recline-curl", "Reclined curl", "Biceps"],
  ["reverse-curl", "Reverse curl", "Forearms"],
  ["bench-press", "Barbell bench press", "Chest"],
  ["squat", "Barbell squat", "Quadriceps"],
  ["dumbbell-row", "Dumbbell row", "Back"],
  ["push-up", "Push-up", "Chest"],
].map(([id, name, muscle]) => ({ id, name, muscle }));

export function todayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-");
}

function parseDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError("Use a date in YYYY-MM-DD format.");
  }
  const parsed = new Date(`${date}T12:00:00`);
  if (!Number.isFinite(parsed.valueOf()) || todayKey(parsed) !== date) {
    throw new RangeError("Enter a real calendar date.");
  }
  return parsed;
}

export function shiftDate(date, amount) {
  const parsed = parseDate(date);
  if (!Number.isInteger(amount)) throw new TypeError("Day offsets must be whole numbers.");
  parsed.setDate(parsed.getDate() + amount);
  return todayKey(parsed);
}

export function startOfWeek(date) {
  return shiftDate(date, -parseDate(date).getDay());
}

export function memoryStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
  };
}

function defaultStorage() {
  try {
    return globalThis.localStorage ?? memoryStorage();
  } catch {
    return memoryStorage();
  }
}

function number(value, { min = 0, max = 100_000, integer = false } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min
      || value > max || (integer && !Number.isInteger(value))) {
    throw new RangeError(`Enter ${integer ? "a whole" : "a"} number from ${min} to ${max}.`);
  }
  return value;
}

function optionalNumber(value, limits) {
  return value === null || value === undefined ? null : number(value, limits);
}

function string(value, { required = false, max = 160 } = {}) {
  if (typeof value !== "string") throw new TypeError("Enter text.");
  const clean = value.trim();
  if (clean.length > max || (required && clean.length === 0)) {
    throw new RangeError(`Enter ${required ? "1 to " : "at most "}${max} characters.`);
  }
  return clean;
}

function bool(value) {
  if (typeof value !== "boolean") throw new TypeError("Select on or off.");
  return value;
}

function enumValue(value, options) {
  if (!options.includes(value)) throw new RangeError("Choose one of the available options.");
  return value;
}

function id(value) {
  const key = string(value, { required: true, max: 100 });
  if (!/^[\w-]+$/.test(key)) throw new RangeError("Invalid identifier.");
  return key;
}

function timestamp(value) {
  return number(value, { integer: true, max: 8_640_000_000_000_000 });
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

function cleanAvatar(value) {
  const avatar = string(value, { max: 450_000 });
  if (avatar && !/^data:image\/(png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(avatar)) {
    throw new TypeError("Choose a PNG, JPEG, or WebP image.");
  }
  return avatar;
}

function blankDay() {
  return {
    meals: [], manualActivity: {}, healthActivity: {}, manualRecovery: {}, healthRecovery: {},
    water: null, weight: null, checklist: {},
  };
}

function initialData() {
  const exercises = structuredClone(EXERCISES);
  return {
    profile: { name: "", handle: "", location: "", avatar: "" },
    goals: Object.fromEntries(GOALS.map(key => [key, null])),
    settings: {
      units: "imperial", notifications: false, health: false,
      alfredConsent: false, alfredRemoteConsent: false,
      mealReminders: false, workoutReminders: false,
    },
    exercises,
    routines: [
      { id: "torso", name: "Torso", subtitle: "Back • Shoulders • Chest", exerciseIds: exercises.slice(0, 9).map(item => item.id) },
      { id: "limbs", name: "Limbs", subtitle: "Legs • Arms", exerciseIds: exercises.slice(9, 20).map(item => item.id) },
    ],
    days: {},
    foods: [],
    savedMeals: [],
    chats: [],
    workouts: [],
    activeWorkout: null,
  };
}

function demoData() {
  const data = initialData();
  data.profile.name = "Guest";
  data.goals = { steps: 10000, calories: 2200, protein: 120, carbs: 250, fat: 60, sleep: 8, water: 80 };
  const day = blankDay();
  const timestamp = new Date(DEMO_DATE + "T12:00:00").getTime();
  day.meals = [
    { id: "demo-breakfast", name: "Breakfast", category: "Breakfast", calories: 500, protein: 25, carbs: 60, fat: 18, servings: 1, image: "breakfast", createdAt: timestamp },
    { id: "demo-lunch", name: "Lunch", category: "Lunch", calories: 750, protein: 40, carbs: 85, fat: 30, servings: 1, image: "lunch", createdAt: timestamp },
    { id: "demo-dinner", name: "Dinner", category: "Dinner", calories: 650, protein: 35, carbs: 75, fat: 24, servings: 1, image: "dinner", createdAt: timestamp },
  ];
  const hourlySteps = [0, 0, 0, 0, 0, 32, 128, 620, 450, 420, 200, 380, 750, 440, 220, 600, 530, 740, 1000, 723, 440, 275, 40, 12];
  const hourlyEnergy = Array.from({ length: 24 }, (_, hour) => Math.round((hour + 1) * 1820 / 24));
  day.manualActivity = { steps: hourlySteps.reduce((sum, value) => sum + value, 0), distance: 3.4, activeEnergy: 280,
    restingEnergy: 1540, hourlySteps, hourlyEnergy };
  data.days[DEMO_DATE] = day;
  for (const [index, steps] of [7550, 6800, 8500, 6300, 8900, 7100].entries()) {
    data.days[shiftDate(DEMO_DATE, -(index + 1))] = { ...blankDay(), manualActivity: { steps } };
  }
  data.chats = ["Plan a workout", "Review meal logs", "Review recovery"].map((title, index) => ({
    id: "demo-chat-" + index, title, updatedAt: timestamp - (index + 1) * 3600000, messages: []
  }));
  return data;
}

const DEMO_SUMMARY = { workouts: 18, calories: 13300, steps: 83000, streakWeeks: 3 };

function makeMeal(meal, current) {
  const macros = Object.fromEntries(MEASURES.map(key => [
    key, number(meal[key] ?? current?.[key] ?? 0),
  ]));
  return {
    id: current?.id ?? (meal.id ? id(meal.id) : newId()),
    name: string(meal.name ?? current?.name, { required: true }),
    category: enumValue(meal.category ?? current?.category ?? "Snack", ["Breakfast", "Lunch", "Dinner", "Snack"]),
    ...macros,
    servings: number(meal.servings ?? current?.servings ?? 1, { min: 0.01, max: 1_000 }),
    image: enumValue(meal.image ?? current?.image ?? "", ["", "breakfast", "lunch", "dinner"]),
    createdAt: current?.createdAt ?? timestamp(meal.createdAt ?? Date.now()),
  };
}

function makeFood(food, current) {
  return {
    ...makeMeal({ ...food, image: "" }, current),
    servingLabel: string(food.servingLabel ?? current?.servingLabel ?? "1 serving"),
  };
}

function patchKnown(target, patch, validators) {
  for (const key of Object.keys(patch)) {
    if (!Object.hasOwn(validators, key)) throw new Error(`Unsupported field: ${key}`);
    target[key] = validators[key](patch[key]);
  }
}

function dataList(value, max = 20_000) {
  if (!Array.isArray(value) || value.length > max) throw new TypeError("Invalid data collection.");
  return value;
}

const activityValidators = {
  ...Object.fromEntries(Object.entries(ACTIVITY).map(([key, limits]) => [key, value => optionalNumber(value, limits)])),
  hourlySteps: value => value === null ? null : dataList(value, 24).map(part => optionalNumber(part, ACTIVITY.steps)),
  hourlyEnergy: value => {
    if (value === null) return null;
    const values = dataList(value, 24).map(part => number(part));
    if (values.some((part, index) => index > 0 && part < values[index - 1])) {
      throw new RangeError("Cumulative energy must stay the same or increase each hour.");
    }
    return values;
  },
};
const recoveryValidators = {
  ...Object.fromEntries(Object.entries(RECOVERY).map(([key, limits]) => [key, value => optionalNumber(value, limits)])),
  restDay: bool,
};
const profileValidators = { name: string, handle: string, location: string, avatar: cleanAvatar };
const goalValidators = Object.fromEntries(GOALS.map(key => [key, value => optionalNumber(value, {
  min: 0.01,
  max: { sleep: 24, water: 1_000, steps: 1_000_000 }[key] ?? 100_000,
  integer: key === "steps",
})]));
const settingValidators = {
  units: value => enumValue(value, ["metric", "imperial"]),
  notifications: bool, health: bool, alfredConsent: bool, alfredRemoteConsent: bool,
  mealReminders: bool, workoutReminders: bool,
};

function upsert(collection, item) {
  const index = collection.findIndex(record => record.id === item.id);
  if (index === -1) collection.push(item);
  else collection[index] = item;
  return item.id;
}

function unique(records) {
  if (new Set(records.map(record => record.id)).size !== records.length) {
    throw new Error("The backup contains duplicate records.");
  }
  return records;
}

function exerciseItem(exercise) {
  return {
    id: exercise.id ? id(exercise.id) : newId(),
    name: string(exercise.name, { required: true }),
    muscle: string(exercise.muscle ?? ""),
  };
}

function routineItem(routine, exercises) {
  const exerciseIds = dataList(routine.exerciseIds ?? [], 100).map(id);
  if (new Set(exerciseIds).size !== exerciseIds.length) throw new Error("An exercise can appear once in a routine.");
  if (exerciseIds.some(key => !exercises.some(entry => entry.id === key))) throw new Error("Choose an exercise from the library.");
  return {
    id: routine.id ? id(routine.id) : newId(),
    name: string(routine.name, { required: true }),
    subtitle: string(routine.subtitle ?? ""),
    exerciseIds,
  };
}

function workoutSet(exerciseId, set) {
  return {
    id: set.id ? id(set.id) : newId(),
    exerciseId: id(exerciseId),
    weight: number(set.weight ?? 0, { max: 10_000 }),
    reps: number(set.reps, { integer: true, min: 1, max: 10_000 }),
    rir: optionalNumber(set.rir, { max: 30 }),
    createdAt: timestamp(set.createdAt ?? Date.now()),
  };
}

function workoutItem(workout, active) {
  parseDate(workout.date);
  const startedAt = timestamp(workout.startedAt);
  const endedAt = workout.endedAt == null ? null : timestamp(workout.endedAt);
  if ((active && endedAt !== null) || (!active && (endedAt === null || endedAt < startedAt))) {
    throw new Error("Invalid workout duration.");
  }
  return {
    id: id(workout.id), date: workout.date, routineId: workout.routineId === null ? null : id(workout.routineId),
    name: string(workout.name, { required: true }), startedAt, endedAt,
    exerciseIds: [...new Set(dataList(workout.exerciseIds ?? [], 100).map(id))],
    sets: unique(dataList(workout.sets, 2_000).map(set => workoutSet(set.exerciseId, set))),
    restUntil: workout.restUntil == null ? null : timestamp(workout.restUntil),
  };
}

function chatItem(chat) {
  return {
    id: chat.id ? id(chat.id) : newId(),
    title: string(chat.title, { required: true }),
    updatedAt: timestamp(chat.updatedAt ?? Date.now()),
    messages: dataList(chat.messages ?? [], 5_000).map(message => ({
      role: enumValue(message.role, ["user", "assistant"]),
      content: string(message.content, { required: true, max: 20_000 }),
      createdAt: timestamp(message.createdAt ?? Date.now()),
    })),
  };
}

function cleanData(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Invalid backup.");
  const data = initialData();
  patchKnown(data.profile, input.profile, profileValidators);
  patchKnown(data.goals, input.goals, goalValidators);
  patchKnown(data.settings, input.settings, settingValidators);
  if (!data.settings.alfredConsent) data.settings.alfredRemoteConsent = false;
  data.exercises = unique(dataList(input.exercises).map(exerciseItem));
  data.routines = unique(dataList(input.routines).map(item => routineItem(item, data.exercises)));
  data.foods = unique(dataList(input.foods).map(food => makeFood(food)));
  data.savedMeals = unique(dataList(input.savedMeals).map(meal => makeMeal(meal)));
  data.workouts = unique(dataList(input.workouts).map(workout => workoutItem(workout, false)));
  data.chats = unique(dataList(input.chats, 2_000).map(chatItem));
  data.activeWorkout = input.activeWorkout ? workoutItem(input.activeWorkout, true) : null;
  if (data.activeWorkout && data.workouts.some(workout => workout.id === data.activeWorkout.id)) {
    throw new Error("An active workout is already in history.");
  }
  for (const date of dataList(Object.keys(input.days), 20_000)) {
    parseDate(date);
    const entry = input.days[date];
    const day = blankDay();
    for (const field of ["manualActivity", "healthActivity"]) patchKnown(day[field], entry[field] ?? {}, activityValidators);
    for (const field of ["manualRecovery", "healthRecovery"]) patchKnown(day[field], entry[field] ?? {}, recoveryValidators);
    for (const key of CHECKLIST) if (Object.hasOwn(entry.checklist, key)) day.checklist[key] = bool(entry.checklist[key]);
    day.water = optionalNumber(entry.water, { max: 1_000 });
    day.weight = optionalNumber(entry.weight, { min: 1, max: 2_000 });
    day.meals = unique(dataList(entry.meals, 2_000).map(meal => makeMeal(meal)));
    data.days[date] = day;
  }
  return data;
}

function round(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function measure(day, key, kind) {
  const manual = day[`manual${kind}`];
  const health = day[`health${kind}`];
  return manual[key] ?? health[key] ?? null;
}

function dayDetails(data, date, recordedWorkouts) {
  parseDate(date);
  const entry = data.days[date] ?? blankDay();
  const meals = entry.meals;
  const amounts = Object.fromEntries(MEASURES.map(key => [
    key, meals.length ? round(meals.reduce((sum, meal) => sum + meal[key] * meal.servings, 0)) : null,
  ]));
  const activity = Object.fromEntries([...Object.keys(ACTIVITY), "hourlySteps", "hourlyEnergy"]
    .map(key => [key, measure(entry, key, "Activity")]));
  const recovery = Object.fromEntries([...Object.keys(RECOVERY), "restDay"]
    .map(key => [key, measure(entry, key, "Recovery")]));
  const workouts = recordedWorkouts ?? data.workouts.filter(workout => workout.date === date);
  const source = key => {
    for (const kind of ["Activity", "Recovery"]) {
      if (entry[`manual${kind}`][key] != null) return "manual";
      if (entry[`health${kind}`][key] != null) return "health";
    }
    return null;
  };
  const sources = Object.fromEntries([...Object.keys(activity), ...Object.keys(recovery)].map(key => [key, source(key)]));
  const readiness = recovery.sleep === null || recovery.fatigue === null || data.goals.sleep === null ? null : {
    kind: "estimate",
    score: Math.round((Math.min(recovery.sleep / data.goals.sleep, 1) + (5 - recovery.fatigue) / 4) * 50),
    basis: "Logged sleep against your sleep goal and your reported fatigue",
  };
  return {
    date, meals, ...amounts, ...activity, ...recovery,
    water: entry.water, weight: entry.weight, checklist: entry.checklist, workouts, sources,
    readiness,
  };
}

function summary(data, date, count) {
  number(count, { min: 1, max: 3660, integer: true });
  const firstDay = shiftDate(date, 1 - count);
  const workoutIndex = new Map();
  for (const workout of data.workouts) {
    if (workout.date < firstDay || workout.date > date) continue;
    if (!workoutIndex.has(workout.date)) workoutIndex.set(workout.date, []);
    workoutIndex.get(workout.date).push(workout);
  }
  const days = Array.from({ length: count }, (_, index) => {
    const key = shiftDate(firstDay, index);
    return dayDetails(data, key, workoutIndex.get(key) ?? []);
  });
  const totals = {};
  const averages = {};
  for (const key of METRICS) {
    const values = days.map(day => day[key]).filter(value => value !== null);
    const total = values.reduce((sum, value) => sum + value, 0);
    totals[key] = values.length ? round(total) : null;
    averages[key] = values.length ? round(total / values.length) : null;
  }
  const workouts = days.flatMap(day => day.workouts);
  const best = new Map();
  const exerciseTrends = {};
  const exerciseNames = new Map(data.exercises.map(({ id, name }) => [id, name]));
  for (const workout of workouts) {
    for (const set of workout.sets) {
      const name = exerciseNames.get(set.exerciseId) ?? "Exercise";
      const record = { exerciseId: set.exerciseId, name, weight: set.weight, reps: set.reps, date: workout.date, workoutId: workout.id };
      const prior = best.get(set.exerciseId);
      if (!prior || set.weight > prior.weight || (set.weight === prior.weight && set.reps > prior.reps)) {
        best.set(set.exerciseId, record);
      }
      if (!Object.hasOwn(exerciseTrends, set.exerciseId)) {
        Object.defineProperty(exerciseTrends, set.exerciseId, { value: [], enumerable: true });
      }
      exerciseTrends[set.exerciseId].push(record);
    }
  }
  const loggedNutrition = days.filter(day => day.calories !== null);
  const calorieGoal = data.goals.calories;
  const nutrition = {
    loggedDays: loggedNutrition.length,
    calorieGoal,
    averageDifference: calorieGoal === null || averages.calories === null
      ? null : round(averages.calories - calorieGoal),
  };
  return {
    days, totals, averages, workouts, records: [...best.values()], exerciseTrends, nutrition,
    consistency: { workoutDays: days.filter(day => day.workouts.length > 0).length, days: count },
  };
}

function initialEnvelope() {
  return { version: VERSION, mode: "live", live: initialData(), demo: null };
}

export function createStore(storage = defaultStorage()) {
  let envelope = initialEnvelope();
  let persisted = null;
  let storageError = null;
  const listeners = new Set();

  function readLatest() {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === persisted) return;
    if (raw === null) envelope = initialEnvelope();
    else {
      const stored = JSON.parse(raw);
      if (stored.version !== VERSION) throw new Error("This Atlas data version is unsupported.");
      envelope = {
        version: VERSION,
        mode: enumValue(stored.mode, ["live", "demo"]),
        live: cleanData(stored.live),
        demo: stored.demo ? cleanData(stored.demo) : null,
      };
      if (envelope.mode === "demo" && !envelope.demo) envelope.demo = demoData();
    }
    persisted = raw;
    storageError = null;
  }

  try {
    readLatest();
  } catch (error) {
    storageError = error;
  }

  const current = () => envelope[envelope.mode];
  const currentDate = () => envelope.mode === "demo" ? DEMO_DATE : todayKey();
  function state() {
    return structuredClone({
      ...current(),
      demo: envelope.mode === "demo",
      demoSummary: envelope.mode === "demo" ? DEMO_SUMMARY : null,
      storageError: storageError?.message ?? null,
    });
  }

  function apply(change, recover = false) {
    try {
      readLatest();
    } catch (error) {
      storageError = error;
      if (!recover) throw error;
    }
    const next = structuredClone(envelope);
    const result = change(next[next.mode], next);
    const serialized = JSON.stringify(next);
    storage.setItem(STORAGE_KEY, serialized);
    persisted = serialized;
    envelope = next;
    storageError = null;
    for (const listener of [...listeners]) {
      try {
        listener(state());
      } catch (error) {
        console.error("Atlas data change listener failed.", error);
      }
    }
    return result;
  }

  function editDay(date, update) {
    parseDate(date);
    return apply(data => {
      const day = data.days[date] ?? blankDay();
      const result = update(day, data);
      data.days[date] = day;
      return result;
    });
  }

  function activeOperation(operation) {
    return apply(data => {
      if (!data.activeWorkout) throw new Error("Start a workout first.");
      return operation(data.activeWorkout, data);
    });
  }

  function removeRecord(list, key, message) {
    const index = list.findIndex(entry => entry.id === key);
    if (index === -1) throw new Error(message);
    list.splice(index, 1);
  }

  return {
    getState: state,
    day: (date = currentDate()) => structuredClone(dayDetails(current(), date)),
    analytics: (date = currentDate(), count = 7) => structuredClone(summary(current(), date, count)),
    context(date = currentDate()) {
      if (!current().settings.alfredConsent) return null;
      return structuredClone({
        date, demo: envelope.mode === "demo",
        goals: current().goals, today: dayDetails(current(), date), weekly: summary(current(), date, 7),
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    updateProfile: patch => apply(data => patchKnown(data.profile, patch, profileValidators)),
    updateGoals: patch => apply(data => patchKnown(data.goals, patch, goalValidators)),
    updateSettings(patch) {
      return apply(data => {
        patchKnown(data.settings, patch, settingValidators);
        if (!data.settings.alfredConsent) data.settings.alfredRemoteConsent = false;
      });
    },
    setDemo(enabled) {
      return apply((_, next) => {
        next.mode = bool(enabled) ? "demo" : "live";
        if (enabled && !next.demo) next.demo = demoData();
      });
    },
    logMeal(date, meal) {
      return editDay(date, day => {
        const item = makeMeal(meal);
        if (day.meals.some(entry => entry.id === item.id)) throw new Error("This meal is already logged.");
        return upsert(day.meals, item);
      });
    },
    updateMeal(date, key, meal) {
      return editDay(date, day => {
        const prior = day.meals.find(item => item.id === key);
        if (!prior) throw new Error("Meal not found.");
        return upsert(day.meals, makeMeal(meal, prior));
      });
    },
    deleteMeal: (date, key) => editDay(date, day => removeRecord(day.meals, key, "Meal not found.")),
    saveMeal: meal => apply(data => upsert(data.savedMeals, makeMeal(meal))),
    deleteSavedMeal: key => apply(data => removeRecord(data.savedMeals, key, "Saved meal not found.")),
    saveFood: food => apply(data => upsert(data.foods, makeFood(food))),
    deleteFood: key => apply(data => removeRecord(data.foods, key, "Food not found.")),
    searchFoods(query = "") {
      const term = string(query).toLocaleLowerCase();
      return structuredClone(current().foods.filter(food => food.name.toLocaleLowerCase().includes(term)));
    },
    logActivity(date, patch, source = "manual") {
      const destination = enumValue(source, ["manual", "health"]) + "Activity";
      return editDay(date, day => patchKnown(day[destination], patch, activityValidators));
    },
    logRecovery(date, patch, source = "manual") {
      const destination = enumValue(source, ["manual", "health"]) + "Recovery";
      return editDay(date, day => patchKnown(day[destination], patch, recoveryValidators));
    },
    syncHealth(date, activity, recovery) {
      return editDay(date, (day, data) => {
        patchKnown(day.healthActivity, activity, activityValidators);
        patchKnown(day.healthRecovery, recovery, recoveryValidators);
        data.settings.health = true;
      });
    },
    clearHealthData: () => apply(data => {
      data.settings.health = false;
      for (const day of Object.values(data.days)) {
        day.healthActivity = {};
        day.healthRecovery = {};
      }
    }),
    logWater(date, ounces) {
      return editDay(date, day => {
        const increment = number(ounces, { min: -1_000, max: 1_000 });
        day.water = round(number((day.water ?? 0) + increment, { max: 1_000 }));
      });
    },
    logWeight: (date, pounds) => editDay(date, day => { day.weight = optionalNumber(pounds, { min: 1, max: 2_000 }); }),
    toggleDaily: (date, key, displayed = false) => editDay(date, day => { day.checklist[enumValue(key, CHECKLIST)] = !(day.checklist[key] ?? bool(displayed)); }),
    saveExercise: exercise => apply(data => upsert(data.exercises, exerciseItem(exercise))),
    saveRoutine: routine => apply(data => upsert(data.routines, routineItem(routine, data.exercises))),
    deleteRoutine: key => apply(data => removeRecord(data.routines, key, "Routine not found.")),
    startWorkout(date, routineId = null) {
      parseDate(date);
      return apply(data => {
        if (data.activeWorkout) return data.activeWorkout.id;
        const routine = data.routines.find(item => item.id === routineId);
        if (routineId !== null && !routine) throw new Error("Routine not found.");
        data.activeWorkout = {
          id: newId(), date, routineId, name: routine?.name ?? "Quick workout",
          exerciseIds: [...(routine?.exerciseIds ?? [])], sets: [], restUntil: null,
          startedAt: Date.now(), endedAt: null,
        };
        return data.activeWorkout.id;
      });
    },
    logSet(exerciseId, set) {
      return activeOperation((workout, data) => {
        if (!data.exercises.some(item => item.id === exerciseId)) throw new Error("Exercise not found.");
        const item = workoutSet(exerciseId, set);
        if (!workout.exerciseIds.includes(exerciseId)) workout.exerciseIds.push(exerciseId);
        return upsert(workout.sets, item);
      });
    },
    undoSet: key => activeOperation(workout => removeRecord(workout.sets, key, "Set not found.")),
    setRest(seconds) {
      return activeOperation(workout => {
        const duration = number(seconds, { max: 3_600, integer: true });
        workout.restUntil = duration ? Date.now() + duration * 1_000 : null;
        return workout.restUntil;
      });
    },
    finishWorkout() {
      return activeOperation((workout, data) => {
        if (workout.sets.length === 0) throw new Error("Log a set before finishing the workout.");
        workout.endedAt = Math.max(Date.now(), workout.startedAt);
        workout.restUntil = null;
        data.workouts.push(workout);
        data.activeWorkout = null;
        return workout.id;
      });
    },
    cancelWorkout: () => activeOperation((_, data) => { data.activeWorkout = null; }),
    addChat: chat => apply(data => upsert(data.chats, chatItem(chat))),
    deleteChat: key => apply(data => removeRecord(data.chats, key, "Chat not found.")),
    exportData: () => JSON.stringify({ app: "Atlas", version: VERSION, mode: envelope.mode, data: current() }, null, 2),
    importData(json) {
      if (typeof json !== "string" || json.length > 10_000_000) throw new TypeError("Choose an Atlas JSON backup under 10 MB.");
      const backup = JSON.parse(json);
      if (backup?.app !== "Atlas" || backup.version !== VERSION || backup.mode !== envelope.mode) {
        throw new Error("The backup does not match this Atlas data mode or version.");
      }
      const restored = cleanData(backup.data);
      restored.settings.alfredRemoteConsent = false;
      restored.settings.health = false;
      return apply((_, next) => {
        if (backup.mode !== next.mode) throw new Error("Switch back to the backup's data mode before importing.");
        next[next.mode] = restored;
      }, true);
    },
    clearData: () => apply((_, next) => { next[next.mode] = next.mode === "demo" ? demoData() : initialData(); }, true),
  };
}

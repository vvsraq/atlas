const macros = [
  ['protein', 'Protein', 'biceps'],
  ['carbs', 'Carbs', 'bowl'],
  ['fat', 'Fats', 'droplet'],
];

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function displayDate(date) {
  return weekday.format(new Date(`${date}T12:00:00`));
}

function percentage(value, goal) {
  return goal > 0 && Number.isFinite(value) ? Math.round((value / goal) * 100) : null;
}

function measured(value, formatNumber, unit = '') {
  return Number.isFinite(value) ? `${formatNumber(value)}${unit}` : '—';
}

function denominator(value, formatNumber, unit = '') {
  return value > 0 ? `/ ${formatNumber(value)}${unit}` : 'Set goal';
}

function arrow(icon) {
  return icon('chevron-right', 15);
}

function titleBlock(context, title) {
  return `<div class="ref-heading"><p>${displayDate(context.date)}</p><h1>${context.esc(title)}</h1></div>${context.week(context.date)}`;
}

function sectionHeader(context, title, action, attributes = '', actionLabel = title) {
  const { icon, esc } = context;
  return `<div class="ref-section-heading"><h2>${esc(title)}</h2>${action ? `<button type="button" class="ref-clear ref-disclosure" data-action="${action}" ${attributes} aria-label="${esc(actionLabel)}">${arrow(icon)}</button>` : ''}</div>`;
}

function metricTile(context, { name, symbol, value, goal, unit = '', route, nutrient }) {
  const { formatNumber, icon, ring } = context;
  const hasSmallRing = unit === ' g';
  const action = nutrient ? `data-action="nutrient-detail" data-nutrient="${nutrient}"` : `data-action="route" data-route="${route}"`;
  return `<button type="button" class="card ref-metric" ${action}>
    <span class="ref-metric-label">${icon(symbol, 15)} ${name}</span>
    <strong>${measured(value, formatNumber, unit)}</strong>
    <span class="ref-metric-goal">${denominator(goal, formatNumber, unit)}</span>
    <span class="ref-metric-ring">${ring(value, goal, hasSmallRing ? 25 : 38, hasSmallRing ? 3 : 4)}</span>
  </button>`;
}

function macroTiles(context, fromHome = false) {
  return `<div class="ref-grid ref-grid-three ref-macros">${macros.map(([key, name, symbol]) => metricTile(context, {
    name, symbol, value: context.day[key], goal: context.state.goals[key], unit: ' g', route: 'nutrition', nutrient: fromHome ? null : key,
  })).join('')}</div>`;
}

function homeOverview(context) {
  const { day, state, icon, formatNumber, esc } = context;
  const { goals } = state;
  const rows = [
    ['workout', 'Workout', 'dumbbell', 'route', 'data-route="workouts"', day.workouts.length > 0],
    ['steps', goals.steps ? `Steps (${formatNumber(goals.steps)})` : 'Steps', 'steps', 'route', 'data-route="steps"', goals.steps > 0 && day.steps >= goals.steps],
    ['nutrition', goals.calories ? `Nutrition (${formatNumber(goals.calories)} kcal)` : 'Nutrition', 'bowl', 'route', 'data-route="nutrition"', day.meals.length > 0 && goals.calories > 0 && day.calories >= goals.calories],
    ['sleep', goals.sleep ? `Sleep (${formatNumber(goals.sleep)} hr)` : 'Sleep', 'bed', 'edit-daily', 'data-field="sleep"', goals.sleep > 0 && day.sleep >= goals.sleep],
    ['hydration', goals.water ? `Hydration (${formatNumber(state.settings.units === 'metric' ? goals.water * .0295735296 : goals.water / 128)} ${state.settings.units === 'metric' ? 'L' : 'gal'})` : 'Hydration', 'droplet', 'edit-daily', 'data-field="hydration"', goals.water > 0 && day.water >= goals.water],
  ];
  return `<section class="card ref-overview ref-card">${sectionHeader(context, 'Daily Overview', 'route', 'data-route="progress"')}
    <ul class="ref-list">${rows.map(([key, label, symbol, action, attributes, complete]) => {
      const checked = Boolean(day.checklist?.[key] ?? complete);
      return `<li class="ref-split-row">
        <button type="button" class="ref-clear ref-row-main" data-action="${action}" ${attributes}>${icon(symbol, 20)}<span>${label}</span></button>
        <button type="button" class="ref-clear ref-check" data-action="toggle-daily" data-key="${key}" aria-label="${esc(label)} complete" aria-pressed="${checked}">${checked ? icon('check-circle', 15) : '<span></span>'}</button>
      </li>`;
    }).join('')}</ul>
  </section>`;
}

function home(context) {
  const { state, icon, esc } = context;
  const plan = state.activeWorkout ?? state.routines[0];
  const hour = new Date().getHours();
  const greeting = state.demo || hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const name = state.profile.name ? `, ${state.profile.name}` : '';
  return `<div class="ref-screen ref-home">
    ${titleBlock(context, `${greeting}${name}.`)}
    <section class="card ref-card ref-training">
      <div class="ref-training-label">Today’s Training</div>
      <button type="button" class="ref-clear ref-disclosure ref-training-detail" data-action="route" data-route="workouts" aria-label="Workout routines">${arrow(icon)}</button>
      <h2>${esc(plan?.name ?? 'Plan a workout')}</h2>
      <p>${esc(plan?.subtitle ?? (state.activeWorkout ? 'Workout in progress' : 'Choose exercises and start logging sets.'))}</p>
      <button type="button" class="ref-training-start" data-action="start-workout" ${!state.activeWorkout && plan?.id ? `data-id="${esc(plan.id)}"` : ''}>${icon('play', 15)} ${state.activeWorkout ? 'Resume Workout' : 'Start Workout'}</button>
    </section>
    <div class="ref-grid ref-grid-two ref-home-metrics">
      ${metricTile(context, { name: 'Steps', symbol: 'steps', value: context.day.steps, goal: state.goals.steps, route: 'steps' })}
      ${metricTile(context, { name: 'Calories', symbol: 'flame', value: context.day.calories, goal: state.goals.calories, route: 'calories' })}
    </div>
    ${macroTiles(context, true)}
    ${homeOverview(context)}
  </div>`;
}

function safeImage(source) {
  if (typeof source !== 'string') return '';
  const isLocal = /^\.?\/?ui\/assets\/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp)$/i.test(source) && !source.includes('..');
  const isInline = /^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(source);
  return isLocal || isInline ? source : '';
}

function nutrition(context) {
  const { state, day, icon, ring, esc, formatNumber } = context;
  const { goals } = state;
  const pct = percentage(day.calories, goals.calories);
  const forDay = [ ['calories', 'Calories', 'flame'], ...macros ];
  return `<div class="ref-screen ref-nutrition">
    ${titleBlock(context, 'Nutrition')}
    <button type="button" class="card ref-card ref-intake" data-action="route" data-route="calories">
      <span>Today’s Intake</span>
      <strong>${measured(day.calories, formatNumber, ' kcal')}</strong>
      <span class="ref-muted">${denominator(goals.calories, formatNumber, ' kcal')}</span>
      <span class="ref-intake-ring">${ring(day.calories, goals.calories, 59, 6, `<span class="ref-intake-percent">${pct === null ? '—' : `${pct}%`}</span>`)}</span>
    </button>
    ${macroTiles(context)}
    <section class="card ref-card ref-meals">
      ${sectionHeader(context, 'Meals', 'add-meal', '', 'Log a meal')}
      ${day.meals.length ? `<ul class="ref-list ref-meal-list">${day.meals.map((meal) => {
        const image = safeImage(meal.image);
        return `<li><button type="button" class="ref-meal" data-action="edit-meal" data-id="${esc(meal.id)}">
          <span class="ref-meal-picture">${image ? `<img src="${esc(image)}" alt="">` : icon('bowl', 24)}</span>
          <span class="ref-meal-type"><strong>${esc(meal.name)}</strong><span>${formatNumber(meal.calories * meal.servings)} kcal</span><small>P ${formatNumber(meal.protein * meal.servings)} g · C ${formatNumber(meal.carbs * meal.servings)} g · F ${formatNumber(meal.fat * meal.servings)} g</small></span>
          ${arrow(icon)}
        </button></li>`;
      }).join('')}</ul>` : '<p class="ref-empty">No meals logged for this day.</p><button type="button" class="ref-training-start" data-action="add-meal">Log Meal</button>'}
    </section>
    <section class="card ref-overview ref-card">${sectionHeader(context, 'Daily Overview', 'route', 'data-route="progress"')}
      <ul class="ref-list">${forDay.map(([key, label, symbol]) => {
        const unit = key === 'calories' ? ' kcal' : ' g';
        const action = key === 'calories' ? 'data-action="route" data-route="calories"' : `data-action="nutrient-detail" data-nutrient="${key}"`;
        const values = goals[key] > 0 ? `${formatNumber(day[key])} / ${formatNumber(goals[key])}${unit}` : measured(day[key], formatNumber, unit);
        return `<li><button type="button" class="ref-clear ref-standard-row" ${action}>${icon(symbol, 18)}<span>${label} (${values})</span><span>${ring(day[key], goals[key], 15, 2)}</span></button></li>`;
      }).join('')}</ul>
    </section>
  </div>`;
}

function detailHeader(context, title, controls = false) {
  const { icon, date } = context;
  return `<header class="ref-detail-heading ${controls ? 'ref-detail-inline' : ''}">
    <button type="button" class="ref-clear ref-back" data-action="back" aria-label="Back">${icon('chevron-left', 21)}</button>
    <h1>${title}</h1><p>${displayDate(date)}</p>
    ${controls ? `<div class="ref-detail-days"><button type="button" data-action="shift-day" data-offset="-1" aria-label="Previous day">${icon('chevron-left', 13)}</button><button type="button" data-action="shift-day" data-offset="1" aria-label="Next day">${icon('chevron-right', 13)}</button></div>` : ''}
  </header>`;
}

function heroRing(context, { value, goal, symbol, goalUnit = '', calories = false }) {
  const { ring, icon, formatNumber } = context;
  const pct = percentage(value, goal);
  const goalLine = calories && goal > 0 ? `of ${formatNumber(goal)}${goalUnit}` : denominator(goal, formatNumber, goalUnit);
  return `<div class="ref-hero-ring"><svg width="0" height="0" aria-hidden="true" class="ref-gradient-defs"><defs><linearGradient id="hero-progress-gradient" x1="1" x2="0" y1="0" y2="1"><stop stop-color="#c2c5ff"/><stop offset="1" stop-color="#a3a7fd"/></linearGradient></defs></svg>${ring(value, goal, calories ? 172 : 187, calories ? 12 : 15, `<span class="ref-hero-ring-copy">
    ${icon(symbol, 28)}<strong>${measured(value, formatNumber)}</strong><span>${goalLine}</span><small>${pct === null ? '—' : `${pct}%${calories ? '' : ' Complete'}`}</small>
  </span>`)}</div>`;
}

function measurementSummary(context, metrics, unit = '') {
  const { icon, formatNumber } = context;
  return metrics.map(([label, symbol, value]) => `<div class="ref-summary-item"><span class="ref-summary-label">${icon(symbol, 18)}<span>${label}</span></span><strong>${measured(value, formatNumber, unit)}</strong></div>`).join('');
}

function hourLabel(hour) {
  const normalized = hour % 24;
  return `${normalized % 12 || 12} ${normalized < 12 ? 'AM' : 'PM'}`;
}

function axisScale(maximum, tickCount) {
  const ideal = Math.max(1, maximum / tickCount);
  const order = 10 ** Math.floor(Math.log10(ideal));
  const step = order * [1, 2, 2.5, 4, 5, 8, 10].find((factor) => factor >= ideal / order);
  const divisions = Math.ceil(maximum / step) || 1;
  return { top: step * divisions, ticks: Array.from({ length: divisions + 1 }, (_, index) => index * step) };
}

function hourlyChart(context, values, { kind, goal, unit }) {
  const { formatNumber } = context;
  if (!Array.isArray(values) || !values.some(Number.isFinite)) return '<p class="ref-empty">Hourly data is unavailable for this day.</p>';
  const width = 338;
  const isLine = kind === 'energy';
  const height = isLine ? 136 : 120;
  const left = 33;
  const right = 3;
  const top = isLine ? 8 : 10;
  const bottom = height - 19;
  const areaWidth = width - left - right;
  const { top: scaleTop, ticks } = axisScale(Math.max(goal ?? 0, ...values.map((value) => value ?? 0)), isLine ? 7 : 5);
  const offset = isLine ? 0 : .5;
  const intervals = Math.max(1, values.length - (isLine ? 1 : 0));
  const x = (index) => left + (index + offset) * areaWidth / intervals;
  const y = (value) => bottom - (bottom - top) * value / scaleTop;
  const points = values.map((value, index) => Number.isFinite(value) ? [x(index), y(value), index, value] : null).filter(Boolean);
  const line = points.map(([pointX, pointY], index) => `${index ? 'L' : 'M'} ${pointX} ${pointY}`).join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  const graph = isLine
    ? `<path class="ref-plot-fill" d="${line} L ${last[0]} ${bottom} L ${first[0]} ${bottom} Z"/><path class="ref-plot-line" d="${line}"/><circle class="ref-plot-point" cx="${last[0]}" cy="${last[1]}" r="3.2"/>`
    : points.map(([pointX, pointY]) => `<rect class="ref-plot-bar" x="${pointX - 3.6}" y="${pointY}" width="7.2" height="${Math.max(0, bottom - pointY)}" rx="1.8"/>`).join('');
  return `<div class="ref-plot ref-plot-${kind}" role="group" aria-label="${isLine ? 'Cumulative energy expenditure by hour' : 'Steps by hour'}">
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
      <defs><linearGradient id="plot-fill-${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8affc" stop-opacity=".7"/><stop offset="1" stop-color="#686ed9" stop-opacity=".05"/></linearGradient></defs>
      ${ticks.map((value) => `<line x1="${left}" x2="${width - right}" y1="${y(value)}" y2="${y(value)}" class="ref-plot-grid"/><text x="${left - 5}" y="${y(value) + 3}" text-anchor="end">${formatNumber(value)}</text>`).join('')}
      ${goal > 0 ? `<line x1="${left}" x2="${width - right}" y1="${y(goal)}" y2="${y(goal)}" class="ref-plot-goal"/>` : ''}
      ${graph}
      ${Array.from({ length: 8 }, (_, index) => `<text x="${x(index * 3 * intervals / (isLine ? 23 : 24)) + (index === 0 ? 1 : 0)}" y="${height - 5}" text-anchor="middle">${hourLabel(index * 3)}</text>`).join('')}
    </svg>
    <div class="ref-chart-selection">${points.map(([pointX, pointY, index, value]) => `<label style="--plot-x:${pointX / width * 100}%;--plot-y:${pointY / height * 100}%" class="${index > 18 ? 'ref-plot-tail' : ''}">
      <input type="radio" name="chart-${kind}" aria-label="${values.length === 24 ? hourLabel(index) : `Sample ${index + 1}`}, ${formatNumber(value)} ${unit}" ${isLine && index === last[2] ? 'checked' : ''}>
      <span>${formatNumber(value)} ${unit}</span>
    </label>`).join('')}</div>
  </div>`;
}

function detailRow(context, { iconName, label, value, action, attributes = '', chevron = false, infoAfterLabel = false }) {
  const { icon, esc } = context;
  const body = `${icon(iconName, 19)}<span class="ref-data-label">${esc(label)}${infoAfterLabel ? icon('info', 12) : ''}</span><span class="ref-detail-value">${esc(value)}</span>${chevron ? arrow(icon) : ''}`;
  return `<li>${action ? `<button type="button" class="ref-clear ref-standard-row ref-data-row" data-action="${action}" ${attributes}>${body}</button>` : `<div class="ref-standard-row ref-data-row">${body}</div>`}</li>`;
}

function steps(context) {
  const { day, state, store, date, formatNumber } = context;
  const goal = state.goals.steps;
  const remaining = goal > 0 && Number.isFinite(day.steps) ? Math.max(goal - day.steps, 0) : null;
  const analytics = store.analytics(date, 7);
  const weekly = analytics.days.map((item) => item.steps).filter(Number.isFinite);
  const weekTotal = weekly.length ? weekly.reduce((total, value) => total + value, 0) : null;
  const peak = day.hourlySteps?.length ? Math.max(...day.hourlySteps.map((value) => value ?? 0)) : 0;
  const peakIndex = peak > 0 ? day.hourlySteps.indexOf(peak) : -1;
  const insights = [
    ['flame', 'Most Active', peakIndex < 0 ? '—' : `${hourLabel(peakIndex)} – ${hourLabel(peakIndex + 1)} (${formatNumber(peak)} steps)`, 'activity-details'],
    ['bars', 'Daily Average (7 days)', measured(weekTotal === null ? null : Math.round(weekTotal / weekly.length), formatNumber, ' steps'), 'route'],
    ['calendar', state.demo ? 'This Week Total' : 'Last 7 Days Total', measured(weekTotal, formatNumber, ' steps'), 'route'],
  ];
  return `<div class="ref-screen ref-steps">
    ${detailHeader(context, 'Steps')}
    ${heroRing(context, { value: day.steps, goal, symbol: 'walk' })}
    <div class="ref-grid ref-grid-three ref-step-summary">${measurementSummary(context, [['Goal', 'steps', goal], ['Completed', 'check-circle', day.steps], ['Remaining', 'dashed-circle', remaining]])}</div>
    <section class="card ref-card ref-hourly">
      <div class="ref-section-heading"><h2>Hourly Activity</h2><strong>${measured(day.steps, formatNumber, ' steps')}</strong></div>
      ${hourlyChart(context, day.hourlySteps, { kind: 'steps', unit: 'steps' })}
    </section>
    <section class="card ref-card ref-insights">
      ${sectionHeader(context, 'Step Insights')}
      <ul class="ref-list">${insights.map(([iconName, label, value, action]) => detailRow(context, { iconName, label, value, action, attributes: action === 'route' ? 'data-route="progress"' : '', chevron: true })).join('')}</ul>
    </section>
    ${state.demo ? '' : '<button type="button" class="ref-training-start" data-action="log-activity">Log Activity</button>'}
  </div>`;
}

function calories(context) {
  const { day, state, icon, formatNumber } = context;
  const goal = state.goals.calories;
  const remaining = goal > 0 && Number.isFinite(day.calories) ? Math.max(0, goal - day.calories) : null;
  const breakdown = [
    ['flame', 'Basal Metabolic Rate (BMR)', day.restingEnergy],
    ['dumbbell', 'Activity & Exercise', day.activeEnergy],
    ['walk', 'Daily Movement (NEAT)', day.movementEnergy],
  ];
  const known = breakdown.map(([, , value]) => value).filter(Number.isFinite);
  const burn = known.length === breakdown.length ? known.reduce((total, value) => total + value, 0) : (day.hourlyEnergy?.filter(Number.isFinite).at(-1) ?? null);
  return `<div class="ref-screen ref-calories">
    ${detailHeader(context, 'Calories', true)}
    <section class="card ref-card ref-calorie-hero" aria-label="Calories consumed">
      ${heroRing(context, { value: day.calories, goal, symbol: 'flame', goalUnit: ' kcal', calories: true })}
      <div class="ref-grid ref-grid-three ref-calorie-summary">${measurementSummary(context, [['Daily Goal', 'target', goal], ['Consumed', 'utensils', day.calories], ['Remaining', 'flame', remaining]], ' kcal')}</div>
    </section>
    <section class="card ref-card ref-calorie-chart">
      <div class="ref-section-heading"><h2>Calorie Burn <span>(Total: ${measured(burn, formatNumber, ' kcal')})</span></h2><button type="button" class="ref-clear ref-disclosure" data-action="energy-info" aria-label="About calorie burn">${icon('info', 15)}</button></div>
      ${hourlyChart(context, day.hourlyEnergy, { kind: 'energy', unit: 'kcal', goal })}
    </section>
    <section class="card ref-card ref-calorie-breakdown">
      ${sectionHeader(context, 'Calories Breakdown')}
      <ul class="ref-list">${breakdown.map(([iconName, label, value]) => detailRow(context, { iconName, label, value: measured(value, formatNumber, ' kcal'), action: 'energy-info', infoAfterLabel: iconName === 'flame' })).join('')}</ul>
    </section>
  </div>`;
}

function liveSummary(state, store) {
  const activeWeeks = new Set(state.workouts.map((workout) => {
    const date = new Date(`${workout.date}T12:00:00`);
    date.setDate(date.getDate() - date.getDay());
    return date.toDateString();
  }));
  const week = new Date();
  week.setDate(week.getDate() - week.getDay());
  if (!activeWeeks.has(week.toDateString())) week.setDate(week.getDate() - 7);
  let streakWeeks = 0;
  while (activeWeeks.has(week.toDateString())) {
    streakWeeks += 1;
    week.setDate(week.getDate() - 7);
  }
  const days = Object.keys(state.days).map((date) => store.day(date));
  return {
    workouts: state.workouts.length,
    calories: days.reduce((total, item) => total + (item.calories ?? 0), 0),
    steps: days.reduce((total, item) => total + (item.steps ?? 0), 0),
    streakWeeks,
  };
}

function profile(context) {
  const { state, icon, esc, day, formatNumber, store } = context;
  const { profile: person, goals } = state;
  const summary = state.demo && state.demoSummary ? state.demoSummary : liveSummary(state, store);
  const avatar = safeImage(person.avatar);
  const secondary = person.location;
  const stats = [ ['dumbbell', 'Workouts', compact.format(summary.workouts)], ['flame', 'Calories', compact.format(summary.calories)], ['shoe', 'Steps', compact.format(summary.steps)], ['trending-up', 'Streak', `${formatNumber(summary.streakWeeks)} wk`] ];
  const goalRows = [ ['steps', 'Steps', 'shoe', ''], ['calories', 'Calories', 'flame', ''], ...macros.map((row) => [...row, ' g']) ];
  const settings = [
    ['notifications', 'bell', 'Notifications'], ['goals', 'sliders', 'Goal & Plan Settings'], ['nutrition', 'apple', 'Nutrition Preferences'], ['sleep', 'bed', 'Sleep Tracking'], ['health', 'watch', 'Health Integrations'], ['privacy', 'shield', 'Privacy & Account'],
  ];
  return `<div class="ref-screen ref-profile">
    <h1 class="ref-profile-title">Profile</h1>
    <section class="ref-person" aria-label="Profile information">
      <div class="ref-avatar">${avatar ? `<img src="${esc(avatar)}" alt="">` : icon('user', 33)}<button type="button" data-action="edit-profile" data-focus="avatar" aria-label="Change profile photo">${icon('camera', 14)}</button></div>
      <div class="ref-identity"><h2>${esc(person.name || 'Your profile')}</h2>${person.handle ? `<p>${esc(person.handle.startsWith('@') ? person.handle : `@${person.handle}`)}</p>` : ''}${secondary ? `<p>${esc(secondary)}</p>` : ''}</div>
      <button type="button" class="ref-edit-profile" data-action="edit-profile">${icon('pencil', 13)} Edit Profile</button>
    </section>
    <section class="card ref-profile-stats" aria-label="Lifetime totals">${stats.map(([symbol, label, value]) => `<button type="button" class="ref-clear" data-action="route" data-route="progress">${icon(symbol, 17)}<strong>${value}</strong><span>${label}</span></button>`).join('')}</section>
    <section class="card ref-card ref-profile-goals">
      <div class="ref-section-heading"><h2>Daily Goals</h2><button type="button" class="ref-clear ref-profile-goal-edit" data-action="edit-goals">Edit Goals ${arrow(icon)}</button></div>
      <ul class="ref-list">${goalRows.map(([key, label, symbol, unit]) => {
        const pct = percentage(day[key], goals[key]);
        return `<li class="ref-goal">${icon(symbol, 19)}<span>${label}</span><span class="ref-goal-center"><span><strong>${measured(day[key], formatNumber, unit)}</strong> ${denominator(goals[key], formatNumber, unit)}</span><span class="ref-goal-track"><span style="width:${Math.min(pct ?? 0, 100)}%"></span></span></span><span>${pct === null ? '—' : `${pct}%`}</span></li>`;
      }).join('')}</ul>
    </section>
    <section class="card ref-card ref-profile-settings">
      ${sectionHeader(context, 'Settings')}
      <ul class="ref-list">${settings.map(([setting, iconName, label]) => detailRow(context, { iconName, label, value: '', action: 'profile-setting', attributes: `data-setting="${setting}"`, chevron: true })).join('')}</ul>
    </section>
  </div>`;
}

const screens = { home, nutrition, steps, calories, profile };

export function renderReference(route, context) {
  return screens[route]?.(context) ?? '';
}

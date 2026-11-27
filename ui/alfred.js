import { isRestrictedAlfredQuestion, restrictedAlfredReply } from "../core/alfred-policy.js";

const prompts = [
  { icon: "dumbbell", title: "Plan a Workout", line: ["Plan a", "Workout"], question: "Create a 4-day workout split for me" },
  { icon: "bowl", title: "Improve Nutrition", line: ["Improve", "Nutrition"], question: "How much protein should I eat daily?" },
  { icon: "chart", title: "Analyze Progress", line: ["Analyze", "Progress"], question: "Analyze my progress and give feedback" },
  { icon: "moon", title: "Optimize Recovery", line: ["Optimize", "Recovery"], question: "How can I improve my sleep?" },
];

const maxQuestionLength = 1500;
const previewTimes = {
  "preview-workout": "Today, 9:14 PM",
  "preview-nutrition": "Today, 6:27 PM",
  "preview-recovery": "Yesterday, 11:02 PM",
};
const interfaces = new WeakMap();
const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const fmt = (number) => format.format(number);
const numberOrNull = (value) => Number.isFinite(value) ? value : null;

function interfaceFor(store) {
  if (!interfaces.has(store)) interfaces.set(store, { current: null, panel: null, pending: false, draft: "", notice: "" });
  return interfaces.get(store);
}

function weeklyDays(recorded) {
  return Array.isArray(recorded?.weekly?.days) ? recorded.weekly.days : [];
}

function observed(metrics, key) {
  return metrics.map((metric) => numberOrNull(metric[key])).filter((value) => value !== null);
}

function average(values) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
}

function sessionCount(day) {
  return Array.isArray(day?.workouts) ? day.workouts.length : 0;
}

function repeatedExerciseNote(recorded) {
  const repeated = Object.values(recorded?.weekly?.exerciseTrends ?? {}).map((entries) => {
    const bySession = new Map();
    for (const entry of entries) {
      const best = bySession.get(entry.workoutId);
      if (!best || entry.weight > best.weight || (entry.weight === best.weight && entry.reps > best.reps)) {
        bySession.set(entry.workoutId, entry);
      }
    }
    return [...bySession.values()].slice(-2);
  }).find((sessions) => sessions.length === 2);
  if (!repeated) return "Log the same lift in at least two sessions to compare performance.";
  const [previous, current] = repeated;
  const days = `${previous.date} and ${current.date}`;
  if (current.weight === previous.weight) return `${current.name}: ${fmt(previous.reps)} to ${fmt(current.reps)} reps at the same weight across sessions on ${days}.`;
  const direction = current.weight > previous.weight ? "a higher weight" : "a lower weight";
  return `${current.name}: the heaviest set used ${direction} in the later session, with ${fmt(current.reps)} reps compared with ${fmt(previous.reps)} across sessions on ${days}.`;
}

function summaryForRemote(recorded) {
  if (!recorded) return null;
  const day = recorded.today ?? {};
  const days = weeklyDays(recorded);
  const nights = observed(days, "sleep");
  const activityDays = observed(days, "steps");
  const distanceDays = observed(days, "distance");
  return {
    today: {
      steps: day.steps, distance: day.distance, sleep: day.sleep, fatigue: day.fatigue,
      restingHR: day.restingHR, hrv: day.hrv, workoutCount: sessionCount(day),
    },
    weekly: {
      workoutCount: days.reduce((count, item) => count + sessionCount(item), 0),
      steps: average(activityDays), sleep: average(nights), distance: average(distanceDays),
      stepsDays: activityDays.length, sleepNights: nights.length, distanceDays: distanceDays.length,
      nutritionDays: days.filter((item) => item.meals?.length).length,
    },
  };
}

export function localAlfredReply(question, recorded) {
  const input = question.toLowerCase();
  if (isRestrictedAlfredQuestion(question)) return restrictedAlfredReply;
  const day = recorded?.today ?? {};
  const days = weeklyDays(recorded);
  if (/sleep|recover|fatigue|readiness|heart rate/.test(input)) {
    const values = observed(days, "sleep");
    const rest = numberOrNull(day.sleep);
    const trend = values.length ? `Over ${values.length} logged night${values.length === 1 ? "" : "s"}, your average was ${fmt(average(values))} hours.` : "There are no logged nights in this seven-day window.";
    const detail = recorded ? [rest === null ? "" : `Your selected day has ${fmt(rest)} hours of sleep logged.`, trend].filter(Boolean).join(" ") : "I can review your sleep log once you turn on record access.";
    const fatigue = numberOrNull(day.fatigue);
    const recovery = fatigue === null ? "" : ` You marked your fatigue as ${fmt(fatigue)} out of 5 on the selected day.`;
    return `${detail}${recovery}\n\nFor a steadier sleep routine, try a consistent wake time and a predictable wind-down after training.`;
  }
  if (/protein|nutrition|meal|calori|fat loss|lose weight|macro|diet|fasting/.test(input)) {
    const logged = day.meals?.length ?? 0;
    const count = days.filter((item) => item.meals?.length).length;
    const detail = recorded ? `You logged ${logged} meal${logged === 1 ? "" : "s"} on the selected day and entries on ${count} day${count === 1 ? "" : "s"} in the last seven days.` : "I can review your meal entries once you turn on record access.";
    return `${detail}\n\nNutrition needs vary as you grow and train. Build regular meals around foods you enjoy and include protein sources such as eggs, yogurt, chicken, tofu, or beans. A registered dietitian can help you work out an individual target.`;
  }
  if (/split|plan.*workout|routine|train.*adjust/.test(input)) {
    const count = days.reduce((total, item) => total + sessionCount(item), 0);
    const detail = recorded ? `Your log shows ${count} completed session${count === 1 ? "" : "s"} in the last seven days.` : "This is a general starting point. Turn on record access to include your logged training.";
    return `${detail}\n\nFor four days, try upper body on Monday and Thursday, and lower body on Tuesday and Saturday. Start with exercises you already know and manageable sets. Allow recovery between sessions and stop an exercise if it causes pain.`;
  }
  if (!recorded) return "I can help with workout ideas, balanced meals, and sleep habits. Turn on record access in Alfred’s + menu to discuss your tracked progress.";
  const lines = [];
  const count = days.reduce((total, item) => total + sessionCount(item), 0);
  const steps = observed(days, "steps");
  const sleep = observed(days, "sleep");
  const daySteps = numberOrNull(day.steps);
  if (daySteps !== null) lines.push(`Selected day: ${fmt(daySteps)} steps recorded.`);
  lines.push(`Seven-day training: ${count} completed workout${count === 1 ? "" : "s"} logged.`);
  if (steps.length) lines.push(`Average steps: ${fmt(average(steps))} across ${steps.length} logged day${steps.length === 1 ? "" : "s"}.`);
  if (sleep.length) lines.push(`Average sleep: ${fmt(average(sleep))} hours across ${sleep.length} logged night${sleep.length === 1 ? "" : "s"}.`);
  if (!steps.length && !sleep.length) lines.push("No steps or sleep entries are available for this seven-day window.");
  if (/progress|performance|strength|workout/.test(input) && count) lines.push(repeatedExerciseNote(recorded));
  return lines.join("\n\n");
}

function chatTimestamp(chat, demo) {
  if (demo && !chat.messages.length && Object.hasOwn(previewTimes, chat.id)) return previewTimes[chat.id];
  const time = new Date(chat.updatedAt);
  if (Number.isNaN(time.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const timeText = time.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (time.toDateString() === today.toDateString()) return `Today, ${timeText}`;
  if (time.toDateString() === yesterday.toDateString()) return `Yesterday, ${timeText}`;
  return `${time.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, ${timeText}`;
}

function emblem() {
  return `<div class="alfred-emblem" aria-hidden="true"><svg width="54" height="53" viewBox="0 0 60 59" fill="none"><path d="M28 1C32 20 35 24 56 29C35 34 32 38 28 58C24 38 20 34 1 29C20 24 24 20 28 1Z" fill="currentColor"/><path d="M45 3C46 8 47 9 52 10C47 11 46 12 45 17C44 12 43 11 38 10C43 9 44 8 45 3Z" fill="currentColor"/></svg></div>`;
}

function chatRows(chats, { icon, esc }, demo) {
  return chats.map((chat) => `<button class="alfred-row alfred-chat-row" type="button" data-action="alfred-chat" data-id="${esc(chat.id)}">
    <span class="alfred-row-icon">${icon("chat", 18)}</span><span class="alfred-row-copy">${esc(chat.title)}<small>${esc(chatTimestamp(chat, demo))}</small></span><span class="alfred-chevron">${icon("chevron", 14)}</span>
  </button>`).join("");
}

function landing(chats, name, demo, context) {
  const { icon, esc } = context;
  return `<div class="alfred-home">
    <section class="alfred-intro">${emblem()}<h2>${name ? `Hi ${esc(name)},` : "Hi,"}</h2><p>I’m Alfred. How can I help you today?</p></section>
    <div class="alfred-quick" aria-label="Alfred quick actions">${prompts.map((prompt, index) => `<button class="alfred-tile card" type="button" aria-label="${prompt.title}" data-action="alfred-prompt" data-index="${index}">${icon(prompt.icon, 25)}<span>${prompt.line.join("<br>")}</span></button>`).join("")}</div>
    <section class="alfred-section card" aria-labelledby="alfred-examples-title">
      <h2 id="alfred-examples-title">${icon("sparkles", 19)} Try Asking</h2>
      <div>${prompts.map((prompt, index) => `<button class="alfred-row" type="button" data-action="alfred-prompt" data-index="${index}"><span class="alfred-row-icon">${icon(prompt.icon, 17)}</span><span class="alfred-row-copy">“${prompt.question}”</span><span class="alfred-chevron">${icon("chevron", 14)}</span></button>`).join("")}</div>
    </section>
    <section class="alfred-section alfred-recents card" aria-labelledby="alfred-recents-title">
      <header><h2 id="alfred-recents-title">${icon("chat", 19)} Recent Chats</h2><button class="alfred-text-button" type="button" data-action="alfred-history">View All ${icon("chevron", 13)}</button></header>
      <div>${chats.length ? chatRows(chats.slice(0, 3), context, demo) : `<p class="alfred-empty">Your conversations will appear here.</p>`}</div>
    </section>
  </div>`;
}

function optionsPanel(settings, context) {
  const { icon } = context;
  return `<section class="alfred-section card alfred-options" aria-label="Alfred options">
    <header><h2>${icon("shield", 18)} Alfred Options</h2><button class="alfred-text-button" type="button" data-action="alfred-options">Done</button></header>
    <div class="alfred-setting"><div><strong>Use my records</strong><small>Let Alfred read your daily and weekly summaries.</small></div><button type="button" class="alfred-toggle" role="switch" aria-checked="${Boolean(settings.alfredConsent)}" aria-label="Use my records" data-action="alfred-consent"></button></div>
    <div class="alfred-setting"><div><strong>Connected mode</strong><small>${connectedAvailable() ? "Enable record access to send chat text and permitted summary metrics to the configured AI provider." : "Available when Atlas has a configured Alfred server."}</small></div><button type="button" class="alfred-toggle" role="switch" aria-checked="${Boolean(settings.alfredRemoteConsent)}" aria-label="Connected mode" data-action="alfred-remote-consent" ${!connectedAvailable() || !settings.alfredConsent || context.state?.demo ? "disabled" : ""}></button></div>
    <button class="alfred-text-button alfred-new" type="button" data-action="alfred-new">${icon("plus", 16)} New conversation</button>
  </section>`;
}

function conversation(chat, pending, context) {
  const { icon, esc } = context;
  return `<section class="alfred-section alfred-thread card" aria-label="Conversation">
    <header><h2>${icon("chat", 18)} ${esc(chat.title)}</h2><button class="alfred-text-button" type="button" data-action="alfred-history">All chats</button></header>
    <div class="alfred-messages" role="log" aria-label="Messages">${chat.messages.length ? chat.messages.map((message) => `<div class="alfred-message alfred-message-${message.role === "user" ? "user" : "assistant"}"><strong>${message.role === "user" ? "You" : "Alfred"}</strong>${esc(message.content)}</div>`).join("") : `<p class="alfred-empty">${context.state?.demo ? "This is a preview conversation. You can start a new exchange below." : "Start with a question below."}</p>`}${pending ? `<p class="alfred-empty">Alfred is replying…</p>` : ""}</div>
  </section>`;
}

export function renderAlfred(context) {
  const { store, icon, esc } = context;
  const state = context.state ?? store.getState();
  const ui = interfaceFor(store);
  const chats = [...(state.chats ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
  const selected = chats.find((chat) => chat.id === ui.current);
  const name = (state.profile?.name ?? "").trim().split(/\s+/)[0];
  const demo = Boolean(state.demo);
  const settings = state.settings ?? {};
  let body = landing(chats, name, demo, context);
  if (ui.panel === "history") {
    body = `<section class="alfred-section alfred-history card" aria-label="Chat history"><header><h2>${icon("chat", 18)} Recent Chats</h2><button class="alfred-text-button" type="button" data-action="alfred-new">${icon("plus", 15)} New chat</button></header>${chats.length ? chatRows(chats, context, demo) : `<p class="alfred-empty">There are no saved conversations yet.</p>`}</section>`;
  } else if (selected) body = conversation(selected, ui.pending, context);
  return `<div class="alfred-page${demo ? " alfred-demo" : ""}">
    <header class="alfred-heading"><h1>Alfred</h1><p>Your Personal AI Assistant</p></header>
    ${body}
    ${ui.panel === "options" ? optionsPanel(settings, context) : ""}
    ${!demo || ui.notice ? `<p class="alfred-status" role="status">${esc(ui.notice || (connectedAvailable() && settings.alfredRemoteConsent ? "Connected mode enabled" : "On-device insights"))}</p>` : ""}
    <form class="alfred-composer card" data-form="alfred" aria-label="Ask Alfred">
      <div class="alfred-input-group"><button class="alfred-add" type="button" data-action="alfred-options" aria-label="Alfred options" aria-expanded="${ui.panel === "options"}">${icon("plus", 18)}</button><input name="question" placeholder="Ask Alfred anything..." aria-label="Message for Alfred" value="${esc(ui.draft)}" maxlength="${maxQuestionLength}" autocomplete="off" ${ui.pending ? "readonly" : ""} required><button class="alfred-mic" type="button" data-action="alfred-mic" aria-label="Dictate a message" ${ui.pending ? "disabled" : ""}>${icon("mic", 19)}</button></div>
      <button type="submit" class="alfred-send" aria-label="Send message" ${ui.pending ? "disabled" : ""}>${icon("send", 18)}</button>
    </form>
  </div>`;
}

function updateUI(ui, patch, context) {
  Object.assign(ui, patch);
  context.render?.();
}

function composerField() {
  return globalThis.document?.querySelector('[data-form="alfred"] [name="question"]');
}

function rememberDraft(ui) {
  ui.draft = composerField()?.value ?? ui.draft;
}

function connectedAvailable() {
  return typeof document === "undefined" ||
    (!document.querySelector('meta[name="atlas-deployment"][content="static"]') &&
      /^https?:$/.test(location.protocol) && !document.documentElement.classList.contains("native"));
}

async function connectedReply(question, history, recorded, state) {
  const response = await fetch("/api/alfred", {
    method: "POST", mode: "same-origin", credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history, remoteConsent: true, shareRecords: state.settings.alfredConsent === true, context: summaryForRemote(recorded) }),
    signal: AbortSignal.timeout(18_000),
  });
  if (!response.ok) throw new Error("Connected service unavailable");
  const payload = await response.json();
  if (typeof payload.answer !== "string" || !payload.answer.trim()) throw new Error("Connected service sent an empty answer");
  return payload.answer.trim();
}

export async function handleAlfredSubmit(source, context) {
  const { store, date } = context;
  const ui = interfaceFor(store);
  const question = String(typeof source === "string" ? source : new FormData(source).get("question") ?? "").trim();
  if (!question || question.length > maxQuestionLength || ui.pending) return true;
  const state = store.getState();
  const mode = state.demo;
  const previous = (state.chats ?? []).find((chat) => chat.id === ui.current);
  const now = Date.now();
  const chat = previous ? { ...previous, messages: [...previous.messages] } : { id: globalThis.crypto.randomUUID(), title: question.length > 52 ? `${question.slice(0, 49)}…` : question, messages: [] };
  const history = chat.messages.slice(-8).map(({ role, content }) => ({ role, content }));
  chat.messages.push({ role: "user", content: question, createdAt: now });
  chat.updatedAt = now;
  store.addChat(chat);
  updateUI(ui, { current: chat.id, pending: true, panel: null, draft: "", notice: "" }, context);
  const recorded = store.context(date);
  let answer;
  let notice = "";
  if (connectedAvailable() && state.settings?.alfredRemoteConsent && !mode && !isRestrictedAlfredQuestion(question)) {
    try {
      answer = await connectedReply(question, history, recorded, state);
      notice = "Connected reply";
    } catch {
      notice = "Connected service unavailable. Showing on-device insights.";
    }
  }
  if (!answer) answer = localAlfredReply(question, recorded);
  const updatedAt = Date.now();
  // Never write a pending reply into the other data set when demo mode changes.
  const currentState = store.getState();
  if (currentState.demo === mode && (currentState.chats ?? []).some((item) => item.id === chat.id)) {
    store.addChat({ ...chat, updatedAt, messages: [...chat.messages, { role: "assistant", content: answer, createdAt: updatedAt }] });
  }
  updateUI(ui, { pending: false, notice }, context);
  return true;
}

function startDictation(ui, context) {
  const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  if (!Recognition) return updateUI(ui, { notice: "Dictation is unavailable here. You can type your message below." }, context);
  try {
    const recognition = new Recognition();
    recognition.onresult = (event) => {
      const words = event.results[0]?.[0]?.transcript ?? "";
      const draft = [composerField()?.value ?? ui.draft, words].filter(Boolean).join(" ").slice(0, maxQuestionLength);
      updateUI(ui, { draft, notice: "" }, context);
      composerField()?.focus();
    };
    recognition.onerror = () => updateUI(ui, { notice: "Dictation could not start. Check your microphone permissions." }, context);
    recognition.start();
  } catch {
    updateUI(ui, { notice: "Dictation is unavailable here. You can type your message below." }, context);
  }
}

export async function handleAlfredAction(action, element, context) {
  if (!action?.startsWith("alfred-")) return false;
  const { store } = context;
  const ui = interfaceFor(store);
  rememberDraft(ui);
  switch (action) {
    case "alfred-prompt": {
      if (ui.pending) break;
      const prompt = prompts[Number(element.dataset.index)];
      if (prompt) {
        ui.current = null;
        updateUI(ui, { panel: null, draft: prompt.question, notice: "" }, context);
        composerField()?.focus();
      }
      break;
    }
    case "alfred-chat":
      updateUI(ui, { current: element.dataset.id, panel: null, draft: "", notice: "" }, context);
      break;
    case "alfred-history":
      updateUI(ui, { panel: ui.panel === "history" ? null : "history", notice: "" }, context);
      break;
    case "alfred-options":
      updateUI(ui, { panel: ui.panel === "options" ? null : "options" }, context);
      break;
    case "alfred-new":
      updateUI(ui, { current: null, panel: null, draft: "", notice: "" }, context);
      composerField()?.focus();
      break;
    case "alfred-consent":
      store.updateSettings({ alfredConsent: !store.getState().settings.alfredConsent });
      updateUI(ui, { notice: "" }, context);
      break;
    case "alfred-remote-consent":
      store.updateSettings({ alfredRemoteConsent: !store.getState().settings.alfredRemoteConsent });
      updateUI(ui, { notice: "" }, context);
      break;
    case "alfred-mic":
      startDictation(ui, context);
      break;
    default:
      return false;
  }
  return true;
}

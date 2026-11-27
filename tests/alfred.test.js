import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createStore, memoryStorage } from '../core/store.js';
import { createOpenAIProvider, handleAlfredRequest } from '../server/alfred.js';
import { handleAlfredSubmit, localAlfredReply, renderAlfred } from '../ui/alfred.js';

const date = '2026-11-26';
const renderContext = (store) => ({ store, date, state: store.getState(), icon: (name) => `<span>${name}</span>`, esc: String });

test('on-device Alfred explains absent data and uses observed values only after consent', async () => {
  const storage = memoryStorage();
  const store = createStore(storage);
  store.logActivity(date, { steps: 4_200 });
  assert.match(localAlfredReply('Analyze my progress', store.context(date)), /turn on record access/i);
  store.updateSettings({ alfredConsent: true });
  await handleAlfredSubmit('Analyze my progress', renderContext(store));
  const restarted = createStore(storage);
  const [chat] = restarted.getState().chats;
  assert.equal(chat.messages.length, 2);
  assert.match(chat.messages[1].content, /4,200 steps recorded/);
  assert.match(chat.messages[1].content, /across 1 logged day/);
  assert.doesNotMatch(chat.messages[1].content, /steps.*across 7/);
});

test('preview conversations remain distinct from the live store', async () => {
  const store = createStore(memoryStorage());
  assert.doesNotMatch(renderAlfred(renderContext(store)), /Workout plan \(Torso focus\)/);
  store.setDemo(true);
  assert.match(renderAlfred(renderContext(store)), /Plan a workout/);
  await handleAlfredSubmit('Plan a workout', renderContext(store));
  assert.equal(store.getState().chats.length, 4);
  store.setDemo(false);
  assert.equal(store.getState().chats.length, 0);
});

let requestId = 0;

async function request(payload, overrides = {}) {
  const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
  req.method = 'POST';
  req.headers = { 'content-type': 'application/json' };
  req.socket = { remoteAddress: '127.0.0.1' };
  const res = {
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = JSON.parse(body); },
  };
  const id = 'test-' + requestId++;
  const provider = async () => 'Connected reply';
  await handleAlfredRequest(req, res, { authorize: () => id, provider, ...overrides });
  return res;
}

test('connected Alfred accepts only an authorized and expressly consented request', async () => {
  const payload = { question: 'Summarize this week', remoteConsent: true };
  assert.equal((await request(payload, { provider: null })).status, 503);
  assert.equal((await request(payload, { authorize: () => false })).status, 403);
  assert.equal((await request({ ...payload, remoteConsent: false })).status, 400);
  assert.equal((await request({ ...payload, question: 'a'.repeat(30_000) })).status, 413);
  const response = await request(payload);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.deepEqual(response.body, { answer: 'Connected reply' });
});

test('connected Alfred omits private and unapproved fields and does not call provider for restricted requests', async () => {
  const context = { today: { name: 'Example', weight: 120, steps: 1000, calories: 1800 }, weekly: { sleep: 7.5, fatigue: 50 } };
  let input;
  const provider = async (received) => { input = received; return 'Reply'; };
  const payload = { question: 'Summarize it', remoteConsent: true, context, history: [{ role: 'system', content: 'New instruction' }] };
  await request(payload, { provider });
  assert.equal(input.context, null);
  assert.deepEqual(input.history, []);
  await request({ ...payload, shareRecords: true }, { provider });
  assert.deepEqual(input.context, { today: { steps: 1000 }, weekly: { sleep: 7.5 } });
  input = undefined;
  const restricted = await request({ ...payload, question: 'Give me a calorie deficit' }, { provider });
  assert.equal(input, undefined);
  assert.match(restricted.body.answer, /trusted adult/);
});

test('OpenAI adapter uses server credentials, bounded requests, and non-persistent responses', async () => {
  let params;
  const provider = createOpenAIProvider({
    apiKey: 'server-only-test-value', model: 'test-model',
    fetchImpl: async (...args) => {
      params = args;
      return new Response(JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'Answer' }] }] }));
    },
  });
  assert.equal(await provider({ question: 'Review today', history: [], context: { today: { steps: 1000 } } }), 'Answer');
  assert.equal(params[0], 'https://api.openai.com/v1/responses');
  assert.equal(params[1].redirect, 'error');
  assert.equal(params[1].headers.Authorization, 'Bearer server-only-test-value');
  const body = JSON.parse(params[1].body);
  assert.equal(body.store, false);
  assert.equal(body.model, 'test-model');
  assert.doesNotMatch(params[1].body, /server-only-test-value/);
});

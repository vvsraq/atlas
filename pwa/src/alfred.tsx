import { useRef } from 'react'
import { Icon } from './scene'
import { formatDate, formatNumber, type Chat, type Totals, type Workout } from './data'

const quickReplies = [
  { label: 'Show my sets', prompt: 'What sets did I log in my last workout?' },
  { label: 'Review my meals', prompt: 'What meals did I log today?' },
  { label: 'Check recovery', prompt: 'What did I log for sleep and recovery?' },
]

export function Alfred({ chats, prompt, setPrompt, send, chat, back, history, info, demo, workout, totals, openWorkout, openNutrition }: {
  chats: Chat[]
  prompt: string
  setPrompt: (value: string) => void
  send: () => void
  chat?: Chat
  back: () => void
  history: () => void
  info: (title: string, text: string) => void
  demo: boolean
  workout?: Workout
  totals?: Totals
  openWorkout: () => void
  openNutrition: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const thread = chat ?? chats[0]
  const choose = (value: string) => { setPrompt(value); input.current?.focus() }

  return <div className="alfred screen wide">
    <header className="alfred-heading">
      <div><h1 tabIndex={-1}>Alfred</h1><p className="form-note">{demo ? 'Demo chat' : 'On-device coach'}</p></div>
      {chat && <button className="text-button" onClick={back}>New chat</button>}
      <button className="icon-button" aria-label="Recent Chats" onClick={history}><Icon name="chat" /></button>
    </header>
    {thread && <p className="chat-time">{thread.time}</p>}
    {thread && <p className="coach-message user-message">{thread.prompt}</p>}
    <div className="coach-message">
      <Icon name="quoteChat" size={24} />
      <p>{thread?.response ?? 'I can recap your meals, sets or sleep from this journal. Pick a quick reply or ask a question.'}</p>
    </div>
    {workout && <button className="panel context-card" onClick={openWorkout}>
      <Icon name="workouts" /><span><strong>{workout.name}</strong>
        <small>{formatDate(workout.day)} · {workout.sets.length} {workout.sets.length === 1 ? 'set' : 'sets'}</small></span>
      <Icon name="right" size={16} />
    </button>}
    {totals && <button className="panel context-card" onClick={openNutrition}>
      <Icon name="nutrition" /><span><strong>Macros logged</strong>
        <small>{formatNumber(totals.protein)} g protein · {formatNumber(totals.carbs)} g carbs · {formatNumber(totals.fat)} g fat</small></span>
      <Icon name="right" size={16} />
    </button>}
    <div className="alfred-dock">
      <div className="coach-chips" aria-label="Quick replies">{quickReplies.map(item => (
        <button className="secondary" key={item.label} onClick={() => choose(item.prompt)}>{item.label}</button>
      ))}</div>
      <form className="coach-form" onSubmit={event => { event.preventDefault(); if (prompt.trim()) send() }}>
        <input ref={input} value={prompt} maxLength={500} onChange={event => setPrompt(event.target.value)}
          aria-label="Ask Alfred" placeholder="Message Alfred" />
        <button type="button" className="icon-button" aria-label="Microphone" onClick={() =>
          info('Microphone', 'Use your keyboard’s dictation if supported. Alfred does not record audio.')}><Icon name="mic" size={17} /></button>
        <button className="send" type="submit" aria-label="Send message" disabled={!prompt.trim()}><Icon name="send" size={17} /></button>
      </form>
    </div>
  </div>
}

import { useState } from 'react'
import { formatDate, formatNumber as fmt, type Profile as Person, type Workout } from './data'
import { feedPreview, timeAgo } from './friendsFeed'
import { asset, Icon, type Glyph } from './scene'

type Props = {person: Person; history: Workout[]; today: string; detailed: boolean}
const shown = 2
const actions: {icon: Glyph; label: string}[] = [
  {icon: 'heart', label: 'Like'}, {icon: 'chat', label: 'Comment'}, {icon: 'share', label: 'Share'},
]

export function Friends({person, history, today, detailed}: Props) {
  const [expanded, setExpanded] = useState(false)
  const card = feedPreview(history, today)
  const rows = expanded ? card.exercises : card.exercises.slice(0, shown)
  const hidden = card.exercises.length - rows.length
  const name = person.handle || person.name
  return <div className="friends screen">
    <div className="screen-heading"><p>Atlas stays on this device</p><h1 tabIndex={-1}>Friends</h1></div>
    <section className="panel friends-empty" aria-labelledby="friends-empty-title">
      <i><Icon name="friends" size={26}/></i>
      <h2 id="friends-empty-title">Friends are coming when Atlas gets accounts</h2>
      <p className="form-note">Your journal never leaves this phone, so there is no one to follow yet. When accounts arrive, friends’ workouts will appear here.</p>
    </section>
    <section className="friends-preview" aria-labelledby="friends-preview-title">
      <h2 id="friends-preview-title" className="eyebrow">Preview: how your workout would look</h2>
      <article className="panel feed-card" aria-label={`Preview of ${card.workout.name}`}>
        <header>
          <span className="feed-avatar">{person.photo
            ? <img src={person.photo.startsWith('data:') ? person.photo : asset(person.photo)} alt=""/>
            : <Icon name="profile" size={22}/>}</span>
          <span className="feed-who"><strong>{name}</strong><small>{timeAgo(card.workout.day, today)} · {formatDate(card.workout.day)}</small></span>
        </header>
        <h3>{card.workout.name || 'Workout'}</h3>
        {card.sample && <p className="form-note" data-testid="feed-sample">Sample workout, shown because your journal has none yet.</p>}
        <dl className="feed-stats">
          <div><dt>Volume</dt><dd>{fmt(card.volume)} lb</dd></div>
          <div><dt>Sets</dt><dd>{card.sets}</dd></div>
          <div><dt>PRs</dt><dd>{card.records}</dd></div>
        </dl>
        <ul className="feed-exercises">
          {rows.map(item => <li key={item.name}>
            <span className="feed-thumb"><Icon name="workouts" size={20}/></span>
            <span className="feed-exercise"><strong>{item.sets} × {item.name}</strong>
              {detailed && <small>Best set {fmt(item.best.weight)} lb × {item.best.reps}</small>}</span>
          </li>)}
        </ul>
        {card.exercises.length > shown && <button type="button" className="text-button feed-more" aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>
          {expanded ? 'Show fewer exercises' : `See ${hidden} more exercise${hidden === 1 ? '' : 's'}`}
        </button>}
        <footer aria-label="Reactions, available when Atlas gets accounts">
          {actions.map(item => <button key={item.label} type="button" disabled aria-label={`${item.label} (available with accounts)`}><Icon name={item.icon} size={20}/></button>)}
        </footer>
      </article>
    </section>
  </div>
}

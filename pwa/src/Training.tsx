import { useState, type ReactNode } from 'react'
import { actionHref, exerciseHref, groupHref } from './anatomy/reference'
import { muscleLabels, type Muscle } from './exercises/types'
import { jointActionLabels } from './jointActions'
import { Icon } from './scene'
import { effortScale, type Principle } from './training/principles'
import {
  catalogExercise, principleById, principleHref, searchPrinciples, searchSplits,
  splitById, splitHref, trainingDisclaimer,
} from './training/reference'
import { splits, weekdays, weeklyFrequency, type Split } from './training/splits'

const daysOptions = [...new Set(splits.map(split => split.daysPerWeek))].sort((a, b) => a - b)

function BackTitle({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <div className="detail-title">
      <a className="back" href={href} aria-label={label}><Icon name="left" size={25} /></a>
      <h1 tabIndex={-1}>{title}</h1>
    </div>
  )
}

function Detail({ title, tab, nutritionBack, libraryBack, children }: {
  title: string; tab: 'splits' | 'principles'; nutritionBack?: string; libraryBack?: string; children: ReactNode
}) {
  return (
    <>
      <BackTitle
        title={title}
        href={libraryBack ?? nutritionBack ?? '#/training/' + tab}
        label={libraryBack ? 'Back to exercise' : nutritionBack ? 'Back to Nutrition topic' : tab === 'splits' ? 'Back to Splits' : 'Back to Principles'}
      />
      <article className="panel library-detail" aria-label={title}>
        {children}
        <p className="form-note">{trainingDisclaimer}</p>
      </article>
    </>
  )
}

function LinkList({ links }: { links: readonly { href: string; name: string }[] }) {
  return (
    <ul>
      {links.map(({ href, name }) => <li key={href}><a className="reference-link" href={href}>{name}</a></li>)}
    </ul>
  )
}

function exerciseLinks(names: readonly string[], from: string) {
  return names.flatMap(name => {
    const exercise = catalogExercise(name)
    return exercise ? [{ name, href: exerciseHref(exercise, from) }] : []
  })
}

function groupLink(group: Muscle, from: string) {
  return {
    name: muscleLabels[group],
    href: groupHref(group, from),
  }
}

function Points({ items }: { items: readonly string[] }) {
  return <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
}

function SplitDetail({ split, libraryBack }: { split: Split; libraryBack?: string }) {
  const from = splitHref(split.id)
  return (
    <Detail title={split.name} tab="splits" libraryBack={libraryBack}>
      <p className="form-note">{split.daysPerWeek} days per week</p>
      <h2>Who it suits</h2>
      <p>{split.suits}</p>
      <h2>Pros</h2>
      <Points items={split.pros} />
      <h2>Cons</h2>
      <Points items={split.cons} />
      <h2>Example week</h2>
      <ol className="training-week">
        {weekdays.map((weekday, index) => {
          const day = split.layout[(index + 1) as keyof Split['layout']]
          return (
            <li key={weekday}>
              <h3>{weekday} · {day?.focus ?? 'Rest'}</h3>
              {day && (
                <>
                  <p>
                    {day.groups.map((group, groupIndex) => {
                      const { href, name } = groupLink(group, from)
                      return <span key={group}>{groupIndex > 0 && ', '}<a className="reference-link" href={href}>{name}</a></span>
                    })}
                  </p>
                  <LinkList links={exerciseLinks(day.exercises, from)} />
                </>
              )}
            </li>
          )
        })}
      </ol>
      <h2 id="weekly-muscle-frequency">Weekly muscle frequency</h2>
      <p className="form-note">Counts days where each group is a listed focus. Exercises may also work other muscles.</p>
      <table className="training-table" aria-labelledby="weekly-muscle-frequency">
        <thead><tr><th scope="col">Muscle group</th><th scope="col">Days per week</th></tr></thead>
        <tbody>
          {[...weeklyFrequency(split)].sort(([a], [b]) => muscleLabels[a].localeCompare(muscleLabels[b])).map(([group, count]) => {
            const { href, name } = groupLink(group, from)
            return (
              <tr key={group}>
                <th scope="row"><a className="reference-link" href={href}>{name}</a></th>
                <td>{count}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <h2>Recovery</h2>
      <p>{split.recovery}</p>
    </Detail>
  )
}

function EffortTable() {
  return (
    <table className="training-table">
      <caption>Lifting effort scale</caption>
      <thead><tr><th scope="col">RPE</th><th scope="col">RIR</th><th scope="col">What it feels like</th></tr></thead>
      <tbody>
        {effortScale.map(({ rpe, rir, meaning }) => (
          <tr key={rpe}><th scope="row">{rpe}</th><td>{rir}</td><td>{meaning}</td></tr>
        ))}
      </tbody>
    </table>
  )
}

function PrincipleDetail({ item, nutritionBack }: { item: Principle; nutritionBack?: string }) {
  const { related } = item
  const from = principleHref(item.id)
  const links = [
    ...related.principles.flatMap(id => {
      const principle = principleById(id)
      return principle ? [{ name: principle.name, href: principleHref(id) }] : []
    }),
    ...(related.splits ?? []).flatMap(id => {
      const split = splitById(id)
      return split ? [{ name: split.name, href: splitHref(id) }] : []
    }),
    ...exerciseLinks(related.exercises ?? [], from),
    ...(related.groups ?? []).map(group => groupLink(group, from)),
    ...(related.actions ?? []).map(id => ({ name: jointActionLabels[id], href: actionHref(id, from) })),
  ]
  return (
    <Detail title={item.name} tab="principles" nutritionBack={nutritionBack}>
      <p>{item.summary}</p>
      <h2>Key points</h2>
      <Points items={item.points} />
      {item.id === 'intensity' && <EffortTable />}
      <h2>How to apply it</h2>
      <p>{item.apply}</p>
      <h2>Common mistakes</h2>
      <Points items={item.mistakes} />
      <h2>Related reference</h2>
      <LinkList links={links} />
      {item.sourceNote && <p className="form-note">{item.sourceNote}</p>}
    </Detail>
  )
}

export function Training({ active, tab, id, nutritionBack, libraryBack }: { active: boolean; tab: string; id: string; nutritionBack?: string; libraryBack?: string }) {
  const [splitQuery, setSplitQuery] = useState('')
  const [principleQuery, setPrincipleQuery] = useState('')
  const [days, setDays] = useState('')
  if (!active) return null

  const showingPrinciples = tab === 'principles'
  const split = tab === 'splits' ? splitById(id) : undefined
  const principle = showingPrinciples ? principleById(id) : undefined
  if (split || principle) {
    return (
      <div className="screen connecting exercise-library">
        {split ? <SplitDetail key={split.id} split={split} libraryBack={libraryBack} /> : principle && <PrincipleDetail key={principle.id} item={principle} nutritionBack={nutritionBack} />}
      </div>
    )
  }

  const label = showingPrinciples ? 'principle' : 'split'
  const rows = showingPrinciples
    ? searchPrinciples(principleQuery).map(item => ({ name: item.name, subtitle: item.summary, href: principleHref(item.id) }))
    : searchSplits(splitQuery, days).map(item => ({ name: item.name, subtitle: item.daysPerWeek + ' days per week', href: splitHref(item.id) }))

  return (
    <div className="screen connecting exercise-library">
      <BackTitle title="Training" href="#/workouts" label="Back to Workouts" />
      {(id || (tab && tab !== 'splits' && !showingPrinciples)) && (
        <p className="form-note" role="status">Training entry unavailable.</p>
      )}
      <nav className="reference-tabs" aria-label="Training sections">
        <a href="#/training/splits" aria-current={!showingPrinciples ? 'page' : undefined}>Splits</a>
        <a href="#/training/principles" aria-current={showingPrinciples ? 'page' : undefined}>Principles</a>
      </nav>
      <div className="library-tools">
        <label>
          Search {label}s
          <input
            type="search"
            value={showingPrinciples ? principleQuery : splitQuery}
            onChange={event => (showingPrinciples ? setPrincipleQuery : setSplitQuery)(event.target.value)}
            placeholder={showingPrinciples ? 'Name or topic' : 'Name, alias, or muscle'}
            maxLength={80}
          />
        </label>
        {!showingPrinciples && (
          <section className="panel library-filters" aria-label="Split filters">
            <label>
              Days per week
              <select value={days} onChange={event => setDays(event.target.value)}>
                <option value="">Any number of days</option>
                {daysOptions.map(count => <option key={count} value={count}>{count} days</option>)}
              </select>
            </label>
          </section>
        )}
      </div>
      <section className="panel list" aria-label={showingPrinciples ? 'Principle results' : 'Split results'}>
        <p className={rows.length ? 'form-note' : 'empty'} role="status">
          {rows.length ? rows.length + ' ' + label + (rows.length === 1 ? '' : 's') : 'No ' + label + 's match.'}
        </p>
        {rows.map(({ name, subtitle, href }) => (
          <a className="row" key={href} href={href}>
            <i><Icon name="workouts" /></i>
            <span className="row-content">
              <span className="row-label">{name}<small>{subtitle}</small></span>
              <Icon name="right" size={15} />
            </span>
          </a>
        ))}
      </section>
      <p className="form-note">{trainingDisclaimer}</p>
    </div>
  )
}

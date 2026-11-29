import { useRef, useState } from 'react'
import { Icon } from './scene'
import { principleById, principleHref } from './training/reference'
import {
  nutritionCategories, nutritionDisclaimer, nutritionLearnHref, nutritionTopicById,
  nutritionTopicHref, searchNutritionTopics, type NutritionTopic,
} from './nutrition/topics'

function TopicDetail({ topic }: { topic: NutritionTopic }) {
  return (
    <article className="panel library-detail" aria-label={topic.name}>
      <p className="form-note">{topic.category}</p>
      <p>{topic.summary}</p>
      <h2>Key points</h2>
      <ul>{topic.points.map(point => <li key={point}>{point}</li>)}</ul>
      {topic.myth && (
        <>
          <h2>Myth and fact</h2>
          <p><strong>Myth</strong> · {topic.myth.claim}</p>
          <p><strong>Fact</strong> · {topic.myth.fact}</p>
        </>
      )}
      <h2>Related topics</h2>
      <ul>
        {topic.related.map(id => (
          <li key={id}>
            <a className="reference-link" href={nutritionTopicHref(id)}>{nutritionTopicById(id)?.name ?? id}</a>
          </li>
        ))}
      </ul>
      {topic.training && (
        <>
          <h2>Training principles</h2>
          <ul>
            {topic.training.map(id => (
              <li key={id}>
                <a className="reference-link" href={principleHref(id) + '?nutritionTopic=' + encodeURIComponent(topic.id)}>
                  {principleById(id)?.name ?? id}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="form-note"><strong>Source</strong> · {topic.source}</p>
    </article>
  )
}

export function NutritionLearn({ active, id }: { active: boolean; id: string }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  if (!active) return null

  const topic = nutritionTopicById(id)
  const results = id ? [] : searchNutritionTopics(query, category)

  return (
    <div className="screen connecting exercise-library nutrition-learn">
      <div className="detail-title">
        <a
          className="back"
          href={id ? nutritionLearnHref : '#/nutrition'}
          aria-label={id ? 'Back to Learn' : 'Back to Nutrition'}
        >
          <Icon name="left" size={25} />
        </a>
        <h1 tabIndex={-1}>{topic?.name ?? (id ? 'Nutrition topic unavailable' : 'Nutrition Learn')}</h1>
      </div>
      <aside className="panel nutrition-disclaimer" aria-label="Education notice">{nutritionDisclaimer}</aside>
      {topic ? <TopicDetail key={topic.id} topic={topic} /> : id ? (
        <p className="form-note">Choose Back to Learn to browse available topics.</p>
      ) : (
        <>
          <div className="library-tools">
            <label>
              Search topics
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                maxLength={80}
              />
            </label>
            <label>
              Category
              <select value={category} onChange={event => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {nutritionCategories.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <p className="form-note" role="status">
            {results.length ? results.length + (results.length === 1 ? ' topic' : ' topics') : 'No topics match.'}
          </p>
          {!results.length && (
            <button
              className="panel nutrition-reset"
              type="button"
              onClick={() => {
                setQuery('')
                setCategory('')
                searchRef.current?.focus()
              }}
            >
              Clear search and category
            </button>
          )}
          {nutritionCategories.map(name => {
            const topics = results.filter(item => item.category === name)
            if (!topics.length) return null
            return (
              <section className="panel list" key={name} aria-label={name}>
                <h2 className="nutrition-category">{name}</h2>
                {topics.map(item => (
                  <a className="row" key={item.id} href={nutritionTopicHref(item.id)}>
                    <i><Icon name="nutrition" /></i>
                    <span className="row-content">
                      <span className="row-label">{item.name}<small>{item.summary}</small></span>
                      <Icon name="right" size={15} />
                    </span>
                  </a>
                ))}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}

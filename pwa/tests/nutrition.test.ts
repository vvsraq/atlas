import assert from 'node:assert/strict'
import test from 'node:test'
import { nutritionCategories, nutritionDisclaimer, nutritionTopicById, nutritionTopicHref, nutritionTopicReturnHref, nutritionTopics, searchNutritionTopics } from '../src/nutrition/topics.ts'
import { principleById } from '../src/training/reference.ts'

test('nutrition topics are complete and all related links resolve', () => {
  assert.ok(nutritionTopics.length >= 25 && nutritionTopics.length <= 35)
  const ids = new Set(nutritionTopics.map(topic => topic.id))
  assert.equal(ids.size, nutritionTopics.length)
  const linkedIds = new Set<string>()
  assert.deepEqual(new Set(nutritionTopics.map(topic => topic.category)), new Set(nutritionCategories))

  for (const topic of nutritionTopics) {
    assert.equal(nutritionTopicById(topic.id), topic)
    assert.match(topic.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    for (const field of [topic.name, topic.summary, topic.source, ...topic.points]) assert.ok(field.trim(), topic.id)
    assert.ok(topic.points.length >= 2, topic.id)
    assert.ok(topic.related.length, topic.id)
    assert.equal(new Set(topic.related).size, topic.related.length, topic.id)
    if (topic.myth) {
      assert.ok(topic.myth.claim.trim(), topic.id)
      assert.ok(topic.myth.fact.trim(), topic.id)
    }
    for (const id of topic.related) {
      assert.notEqual(id, topic.id, 'Self link on ' + id)
      assert.ok(ids.has(id), topic.id + ' links to missing topic ' + id)
      linkedIds.add(id)
    }
    if (topic.training) {
      assert.ok(topic.training.length, topic.id)
      assert.equal(new Set(topic.training).size, topic.training.length, topic.id)
      for (const id of topic.training) {
        assert.ok(principleById(id), topic.id + ' links to missing Training principle ' + id)
        assert.equal(nutritionTopicReturnHref(topic.id, id), nutritionTopicHref(topic.id))
      }
    }
  }
  assert.deepEqual(linkedIds, ids, 'Every topic has at least one incoming related link')
})

test('nutrition content contains no target-like phrasing', () => {
  const targetLike = /\byour\s+(?:(?:daily|personal|calorie|protein|macro)\s+)*targets?\b|\byou\s+should\s+eat\b|\b(?:aim\s+for|eat|consume|get)\s+(?:about\s+)?(?:x|[\d,.]+|one|two|three|four|five)\s*(?:kcal|calories|g\b|grams?)\b/i
  for (const phrase of ['your target', 'Your daily protein target', 'you should eat', 'eat X calories', 'eat 2,000 calories', 'aim for 50 g']) {
    assert.match(phrase, targetLike)
  }
  for (const topic of nutritionTopics) {
    const copy = [topic.name, topic.category, topic.summary, ...topic.points, topic.myth?.claim, topic.myth?.fact, topic.source]
    assert.doesNotMatch(copy.join(' '), targetLike, topic.id)
  }
  assert.doesNotMatch(nutritionDisclaimer, targetLike)
})

test('nutrition topic search combines words and category', () => {
  assert.deepEqual(searchNutritionTopics('  MONOHYDRATE   Creatine ', 'Supplements').map(topic => topic.id), ['creatine'])
  assert.deepEqual(searchNutritionTopics('creatine', 'Energy'), [])
  assert.deepEqual(searchNutritionTopics('beta alanine', 'Supplements').map(topic => topic.id), ['beta-alanine'])
  assert.deepEqual(searchNutritionTopics('shake is delayed', '').map(topic => topic.id), ['timing-myths'])
  assert.equal(searchNutritionTopics('', '').length, nutritionTopics.length)
})

test('Training return links accept only topics that link to that principle', () => {
  assert.equal(nutritionTopicReturnHref(null, 'recovery'), undefined)
  assert.equal(nutritionTopicReturnHref('https://example.com/', 'recovery'), undefined)
  assert.equal(nutritionTopicReturnHref('calories', 'recovery'), undefined)
  assert.equal(nutritionTopicReturnHref('post-workout', 'consistency'), undefined)
})

test('related-topic links connect the full Nutrition Learn catalog', () => {
  const reachable = new Set<string>()
  const pending = [nutritionTopics[0].id]
  while (pending.length) {
    const id = pending.pop()!
    if (reachable.has(id)) continue
    const topic = nutritionTopicById(id)
    assert.ok(topic, id)
    reachable.add(id)
    pending.push(...topic.related)
  }
  assert.deepEqual(reachable, new Set(nutritionTopics.map(topic => topic.id)))
})

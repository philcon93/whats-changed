import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cameFrom, toPayload } from './event.ts'

test('keeps only the domain someone came from', () => {
  const referrer = 'https://www.reddit.com/r/australia/comments/abc?q=private'
  assert.equal(cameFrom({ referrer, search: '' }), 'reddit.com')
  assert.equal(cameFrom({ referrer: '', search: '' }), 'direct')
})

test('prefers a link tag, but ignores one that is not a plain word', () => {
  assert.equal(cameFrom({ referrer: '', search: '?utm_source=Facebook' }), 'facebook')
  assert.equal(cameFrom({ referrer: '', search: '?utm_source=me@example.com' }), 'direct')
})

test('sends exactly these fields and nothing else', () => {
  const visit = { id: 'visit-1', referrer: '', search: '?income=80000' }
  assert.deepEqual(toPayload('key', visit, { name: 'knew_before_answered', answer: 'some' }), {
    api_key: 'key',
    event: 'knew_before_answered',
    distinct_id: 'visit-1',
    properties: {
      answer: 'some',
      came_from: 'direct',
      $process_person_profile: false,
      $geoip_disable: true,
    },
  })
})

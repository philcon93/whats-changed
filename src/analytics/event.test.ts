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

test('utm_source wins over the referrer', () => {
  assert.equal(
    cameFrom({
      referrer: 'https://www.reddit.com/r/australia',
      search: '?utm_source=newsletter',
    }),
    'newsletter',
  )
})

test('accepts a plain tag and rejects tags that are not a short token', () => {
  assert.equal(cameFrom({ referrer: '', search: '?utm_source=A_b-1.2' }), 'a_b-1.2')

  const rejected = ['', 'a'.repeat(41), 'has space', 'me@example.com']
  for (const tag of rejected) {
    const search = `?utm_source=${encodeURIComponent(tag)}`
    assert.equal(
      cameFrom({ referrer: 'https://www.reddit.com/r/australia', search }),
      'reddit.com',
    )
    assert.equal(cameFrom({ referrer: '', search }), 'direct')
  }
})

test('keeps the referrer host and treats a non-URL as direct', () => {
  assert.equal(cameFrom({ referrer: 'https://www.example.com/path?q=1', search: '' }), 'example.com')
  assert.equal(cameFrom({ referrer: 'https://news.example.com', search: '' }), 'news.example.com')
  assert.equal(cameFrom({ referrer: 'not a url', search: '' }), 'direct')
})

test('payload never includes visit answers', () => {
  const visit = {
    id: 'visit-1',
    referrer: 'https://www.reddit.com/r/australia',
    search: '?income=80000&scripts=2&hasCard=true',
  }
  const events = [
    { name: 'page_opened' as const },
    { name: 'calculation_completed' as const },
    { name: 'source_opened' as const, source: 'ATO resident tax rates' },
    { name: 'share_clicked' as const },
    { name: 'newsletter_clicked' as const },
  ]

  for (const event of events) {
    const payload = toPayload('key', visit, event)
    assert.deepEqual(Object.keys(payload).sort(), ['api_key', 'distinct_id', 'event', 'properties'])

    const allowed = new Set(['came_from', '$process_person_profile', '$geoip_disable'])
    if ('source' in event) allowed.add('source')
    for (const key of Object.keys(payload.properties)) {
      assert.ok(allowed.has(key), `unexpected property ${key}`)
    }

    const encoded = JSON.stringify(payload)
    for (const secret of ['income', 'scripts', 'hasCard', 'tax', 'saving']) {
      assert.equal(
        Object.hasOwn(payload, secret) || Object.hasOwn(payload.properties, secret),
        false,
        `payload must not contain ${secret}`,
      )
    }
    assert.equal(encoded.includes(visit.search), false)
    if ('source' in event) assert.equal(payload.properties.source, event.source)
  }
})

test('search string is not copied into the payload', () => {
  const visit = { id: 'visit-1', referrer: '', search: '?income=80000&utm_source=share' }
  const payload = toPayload('key', visit, { name: 'page_opened' })
  assert.equal(payload.properties.came_from, 'share')
  assert.equal(JSON.stringify(payload).includes('80000'), false)
  assert.equal(JSON.stringify(payload).includes(visit.search), false)
})

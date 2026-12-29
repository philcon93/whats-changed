import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dollars, dollarsAndCents } from './format.ts'

test('whole dollars round, then format as en-AU currency with no cents', () => {
  assert.equal(dollars(0), '$0')
  assert.equal(dollars(1234.4), '$1,234')
  assert.equal(dollars(1234.5), '$1,235')
  assert.equal(dollars(1234.4), dollars(Math.round(1234.4)))
  assert.equal(dollars(1234.5), dollars(Math.round(1234.5)))
})

test('dollars and cents always show two decimal places', () => {
  assert.equal(dollarsAndCents(25), '$25.00')
  assert.equal(dollarsAndCents(42.5), '$42.50')
})

test('negative amounts keep the minus sign', () => {
  assert.equal(dollars(-1234), '-$1,234')
  assert.equal(dollarsAndCents(-42.5), '-$42.50')
  assert.ok(dollars(-1).includes('-'))
  assert.ok(dollarsAndCents(-1).includes('-'))
})

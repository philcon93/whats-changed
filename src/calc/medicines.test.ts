// Runs on Node's built-in test runner, which needs explicit file extensions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import medicines from '../policies/medicines.json' with { type: 'json' }
import { yearlyScriptCost } from './medicines.ts'

const ruleSets = [
  medicines.before.general,
  medicines.before.concession,
  medicines.now.general,
  medicines.now.concession,
]

const near = (actual: number, expected: number, within = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= within, `expected ${expected}, got ${actual}`)

const fullPriceScripts = (rules: { price: number; threshold: number }) =>
  Math.ceil(rules.threshold / rules.price)

test('zero scripts cost nothing and one script costs the listed price', () => {
  for (const rules of ruleSets) {
    near(yearlyScriptCost(0, rules), 0)
    near(yearlyScriptCost(1, rules), rules.price)
  }
})

test('the safety net starts on the script after the last full-price one', () => {
  for (const rules of ruleSets) {
    const full = fullPriceScripts(rules)
    near(yearlyScriptCost(full, rules), full * rules.price)
    near(yearlyScriptCost(full + 1, rules), full * rules.price + rules.priceAfter)
  }

  // Existing general 2022 case: 36 scripts is full + 1 for that rule set.
  near(yearlyScriptCost(36, medicines.before.general), 1_494.3)
})

test('2026 concession scripts are free after the safety-net crossing', () => {
  const rules = medicines.now.concession
  const full = fullPriceScripts(rules)
  near(yearlyScriptCost(full, rules), full * 7.7)
  near(yearlyScriptCost(60, rules), full * 7.7)
  near(yearlyScriptCost(full, rules), yearlyScriptCost(60, rules))
})

test('2026 general scripts stay at the reduced price after the safety net', () => {
  const rules = medicines.now.general
  const full = fullPriceScripts(rules)
  near(yearlyScriptCost(full + 1, rules) - yearlyScriptCost(full, rules), 7.7)
  near(yearlyScriptCost(full + 2, rules) - yearlyScriptCost(full + 1, rules), 7.7)
  assert.notEqual(rules.priceAfter, 0)
})

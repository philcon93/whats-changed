// Runs on Node's built-in test runner, which needs explicit file extensions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import tax from '../policies/income-tax.json' with { type: 'json' }
import medicines from '../policies/medicines.json' with { type: 'json' }
import { yearlyScriptCost } from './medicines.ts'
import { lowIncomeOffset, lowMiddleIncomeOffset, taxBreakdown, taxSaving } from './tax.ts'

const now = tax.current
const [y2022, y2024, stage3] = tax.baselines

const near = (actual: number, expected: number, within = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= within, `expected ${expected}, got ${actual}`)

test('2026–27 tax matches the base amounts the ATO publishes', () => {
  near(taxBreakdown(45_000, now).beforeOffsets, 4_020)
  near(taxBreakdown(135_000, now).beforeOffsets, 31_020)
  near(taxBreakdown(190_000, now).beforeOffsets, 51_370)
})

test('2021–22 and 2023–24 tax match the base amounts the ATO publishes', () => {
  for (const rules of [y2022, y2024]) {
    near(taxBreakdown(45_000, rules).beforeOffsets, 5_092)
    near(taxBreakdown(120_000, rules).beforeOffsets, 29_467)
    near(taxBreakdown(180_000, rules).beforeOffsets, 51_667)
  }
})

test('low income offset follows the ATO table', () => {
  near(lowIncomeOffset(37_500), 700)
  near(lowIncomeOffset(45_000), 325)
  near(lowIncomeOffset(66_667), 0)
  near(lowIncomeOffset(70_000), 0)
})

test('2021–22 low and middle income offset follows the ATO table', () => {
  near(lowMiddleIncomeOffset(37_000), 675)
  near(lowMiddleIncomeOffset(48_000), 1_500)
  near(lowMiddleIncomeOffset(90_000), 1_500)
  near(lowMiddleIncomeOffset(125_999), 420, 0.05)
  near(lowMiddleIncomeOffset(126_000), 0)
})

test('offsets never take tax below zero', () => {
  near(taxBreakdown(20_000, y2022).tax, 0)
})

test('gains and losses match examples worked by hand', () => {
  near(taxSaving(48_000, y2022, now), -353)
  near(taxSaving(80_000, y2022, now), 447)
  near(taxSaving(80_000, y2024, now), 1_947)
  near(taxSaving(80_000, stage3, now), 1_072)
  near(taxSaving(200_000, stage3, now), -4_278)
})

test('scripts below the safety net cost price × quantity', () => {
  near(yearlyScriptCost(0, medicines.now.general), 0)
  near(yearlyScriptCost(24, medicines.before.general), 1_020)
  near(yearlyScriptCost(24, medicines.now.general), 600)
})

test('concession scripts are free after exactly 36', () => {
  near(yearlyScriptCost(36, medicines.before.concession), 244.8)
  near(yearlyScriptCost(60, medicines.before.concession), 244.8)
  near(yearlyScriptCost(60, medicines.now.concession), 277.2)
})

test('general scripts drop to the lower price after the safety net', () => {
  // 35 × $42.50 = $1,487.50 is the first total past $1,457.10.
  near(yearlyScriptCost(36, medicines.before.general), 1_494.3)
})

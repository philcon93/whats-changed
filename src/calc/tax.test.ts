// Runs on Node's built-in test runner, which needs explicit file extensions.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import tax from '../policies/income-tax.json' with { type: 'json' }
import { lowIncomeOffset, lowMiddleIncomeOffset, taxBreakdown, taxSaving } from './tax.ts'

const now = tax.current
const [y2022, y2024, stage3] = tax.baselines
const allRules = [now, y2022, y2024, stage3]

const near = (actual: number, expected: number, within = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= within, `expected ${expected}, got ${actual}`)

test('tax-free threshold is zero for every rule set', () => {
  for (const rules of allRules) {
    near(taxBreakdown(0, rules).tax, 0)
    near(taxBreakdown(18_200, rules).beforeOffsets, 0)
    near(taxBreakdown(18_200, rules).tax, 0)
    assert.ok(
      taxBreakdown(18_201, rules).beforeOffsets > 0,
      `${rules.id}: income of 18_201 should produce tax before offsets`,
    )
  }
})

test('bracket joins use the next rate one dollar above the join', () => {
  const joins: { rules: typeof now; incomes: number[] }[] = [
    { rules: now, incomes: [45_000, 135_000, 190_000] },
    { rules: y2022, incomes: [45_000, 120_000, 180_000] },
    { rules: y2024, incomes: [45_000, 120_000, 180_000] },
    { rules: stage3, incomes: [45_000, 200_000] },
  ]

  for (const { rules, incomes } of joins) {
    for (const join of incomes) {
      const atJoin = taxBreakdown(join, rules).beforeOffsets
      const next = rules.brackets.find((bracket) => bracket.over === join)
      assert.ok(next, `${rules.id}: missing bracket starting at ${join}`)
      near(taxBreakdown(join + 1, rules).beforeOffsets, atJoin + next.rate)
    }
  }

  near(taxBreakdown(45_000, now).beforeOffsets, 4_020)
  near(taxBreakdown(135_000, now).beforeOffsets, 31_020)
  near(taxBreakdown(190_000, now).beforeOffsets, 51_370)
  near(taxBreakdown(45_001, now).beforeOffsets, taxBreakdown(45_000, now).beforeOffsets + 0.3)

  for (const rules of [y2022, y2024]) {
    near(taxBreakdown(45_000, rules).beforeOffsets, 5_092)
    near(taxBreakdown(120_000, rules).beforeOffsets, 29_467)
    near(taxBreakdown(180_000, rules).beforeOffsets, 51_667)
  }

  near(taxBreakdown(45_000, stage3).beforeOffsets, 5_092)
  near(taxBreakdown(200_000, stage3).beforeOffsets, 51_592)
})

test('low income tax offset phases out from the published edges', () => {
  near(lowIncomeOffset(0), 700)
  near(lowIncomeOffset(37_501), 700 - 0.05)
  near(lowIncomeOffset(45_001), 325 - 0.015)

  let firstGone = 66_667
  while (lowIncomeOffset(firstGone) > 0 && firstGone < 100_000) firstGone += 1
  near(lowIncomeOffset(firstGone), 0)
  for (let income = firstGone; income <= firstGone + 50; income += 1) {
    near(lowIncomeOffset(income), 0)
  }
  near(lowIncomeOffset(firstGone + 1_000), 0)
})

test('2021–22 low and middle income offset follows the phase edges', () => {
  near(lowMiddleIncomeOffset(0), 675)
  near(lowMiddleIncomeOffset(37_001), 675 + 0.075)
  near(lowMiddleIncomeOffset(48_001), 1_500)
  near(lowMiddleIncomeOffset(90_001), 1_500 - 0.03)
  for (const income of [126_000, 126_001, 200_000]) {
    near(lowMiddleIncomeOffset(income), 0)
  }
})

test('offsets cannot refund tax', () => {
  near(taxBreakdown(20_000, y2022).tax, 0)

  const atThreshold = taxBreakdown(18_200, y2022)
  near(atThreshold.beforeOffsets, 0)
  near(atThreshold.offsetsUsed, 0)
  near(atThreshold.tax, 0)

  const overOffset = taxBreakdown(20_000, y2022)
  assert.ok(lowIncomeOffset(20_000) + lowMiddleIncomeOffset(20_000) > overOffset.beforeOffsets)
  near(overOffset.offsetsUsed, overOffset.beforeOffsets)
  near(overOffset.tax, 0)

  near(taxBreakdown(80_000, now).offsetsUsed, 0)
})

test('taxSaving is the drop in tax under now, and is zero against the same rules', () => {
  near(
    taxSaving(80_000, y2022, now),
    taxBreakdown(80_000, y2022).tax - taxBreakdown(80_000, now).tax,
  )
  for (const income of [0, 80_000, 200_000]) {
    near(taxSaving(income, now, now), 0)
  }
})

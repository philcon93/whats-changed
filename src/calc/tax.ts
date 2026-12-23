export type Source = { label: string; url: string }

export type TaxRules = {
  id: string
  name: string
  brackets: { over: number; rate: number }[]
  /** Whether the 2021–22 low and middle income tax offset applies. */
  lmito: boolean
  history: string
  sources: Source[]
}

/** Low income tax offset. Identical in every set of rules compared here. */
export function lowIncomeOffset(income: number): number {
  if (income <= 37_500) return 700
  if (income <= 45_000) return 700 - 0.05 * (income - 37_500)
  return Math.max(0, 325 - 0.015 * (income - 45_000))
}

/** Low and middle income tax offset at its 2021–22 amounts. */
export function lowMiddleIncomeOffset(income: number): number {
  if (income >= 126_000) return 0
  if (income <= 37_000) return 675
  if (income <= 48_000) return Math.min(1_500, 675 + 0.075 * (income - 37_000))
  if (income <= 90_000) return 1_500
  return 1_500 - 0.03 * (income - 90_000)
}

export function taxBreakdown(income: number, rules: TaxRules) {
  const beforeOffsets = rules.brackets.reduce((sum, { over, rate }, i) => {
    const top = rules.brackets[i + 1]?.over ?? Infinity
    return sum + Math.max(0, Math.min(income, top) - over) * rate
  }, 0)
  const offsets =
    lowIncomeOffset(income) + (rules.lmito ? lowMiddleIncomeOffset(income) : 0)
  // Offsets are non-refundable: they can reduce tax to zero but no further.
  const offsetsUsed = Math.min(beforeOffsets, offsets)
  return { beforeOffsets, offsetsUsed, tax: beforeOffsets - offsetsUsed }
}

/** Positive means less tax under `now` than under `before`. */
export function taxSaving(income: number, before: TaxRules, now: TaxRules): number {
  return taxBreakdown(income, before).tax - taxBreakdown(income, now).tax
}

export type ScriptRules = {
  price: number
  /** Yearly spend at which the safety net starts. */
  threshold: number
  priceAfter: number
}

/**
 * Yearly cost of scripts that are each charged at the maximum price.
 * Works in cents so the safety net starts on exactly the right script.
 */
export function yearlyScriptCost(scripts: number, rules: ScriptRules): number {
  const price = Math.round(rules.price * 100)
  const threshold = Math.round(rules.threshold * 100)
  const priceAfter = Math.round(rules.priceAfter * 100)
  const atFullPrice = Math.min(scripts, Math.ceil(threshold / price))
  return (atFullPrice * price + (scripts - atFullPrice) * priceAfter) / 100
}

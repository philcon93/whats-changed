import { useMemo } from 'react'
import { taxSaving, type TaxRules } from './calc/tax'
import { dollars } from './format'

export const CHART_MAX = 250_000
const W = 800
const H = 300
const STEP = 500

type Props = { income: number; before: TaxRules; now: TaxRules }

/** Tax saving at every income, so people can see who gains and who loses. */
export function IncomeChart({ income, before, now }: Props) {
  const { x, y, zero, gain, loss, best, worst } = useMemo(() => {
    const points = Array.from({ length: CHART_MAX / STEP + 1 }, (_, i) => ({
      income: i * STEP,
      saving: taxSaving(i * STEP, before, now),
    }))
    const top = Math.max(500, ...points.map((p) => p.saving)) * 1.15
    const bottom = Math.min(-500, ...points.map((p) => p.saving)) * 1.15
    const x = (value: number) => (value / CHART_MAX) * W
    const y = (value: number) => ((top - value) / (top - bottom)) * H
    const zero = y(0)

    const area = (clamp: (n: number) => number) =>
      `M0,${zero}` +
      points.map((p) => `L${x(p.income)},${y(clamp(p.saving))}`).join('') +
      `L${W},${zero}Z`

    const best = Math.max(...points.map((p) => p.saving))
    const worst = Math.min(...points.map((p) => p.saving))
    const gain = area((n) => Math.max(0, n))
    const loss = area((n) => Math.min(0, n))
    return { x, y, zero, gain, loss, best, worst }
  }, [before, now])

  const shown = Math.min(income, CHART_MAX)
  const saving = taxSaving(shown, before, now)

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={
          `Change in yearly tax for incomes up to ${dollars(CHART_MAX)}. ` +
          `The biggest saving is ${dollars(Math.max(0, best))} and ` +
          `the biggest increase is ${dollars(Math.max(0, -worst))}.`
        }
      >
        <path className="gain" d={gain} />
        <path className="loss" d={loss} />
        <line className="zero" x1="0" x2={W} y1={zero} y2={zero} />
        <line className="you" x1={x(shown)} x2={x(shown)} y1="0" y2={H} />
        <circle className="you-dot" cx={x(shown)} cy={y(saving)} r="8" />
      </svg>
      <div className="axis" aria-hidden="true">
        <span>$0</span>
        <span>$125,000</span>
        <span>$250,000</span>
      </div>
      <figcaption>
        <span className="key key-gain">Less tax now, by up to {dollars(Math.max(0, best))}</span>
        <span className="key key-loss">More tax now, by up to {dollars(Math.max(0, -worst))}</span>
        {income > CHART_MAX && (
          <span>Your income is past the edge of this chart. Your result above is still correct.</span>
        )}
      </figcaption>
    </figure>
  )
}

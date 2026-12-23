import { useEffect, useRef, useState } from 'react'
import { track, trackOnce } from './analytics/track'
import { yearlyScriptCost } from './calc/medicines'
import { taxBreakdown, type Source } from './calc/tax'
import { dollars, dollarsAndCents } from './format'
import { About, Engage } from './Engage'
import { CHART_MAX, IncomeChart } from './IncomeChart'
import taxPolicy from './policies/income-tax.json'
import medicines from './policies/medicines.json'

const MAX_INCOME = 10_000_000
const MAX_SCRIPTS = 50

/** Reads typed text as a whole number between 0 and max. */
const toNumber = (text: string, max: number) =>
  Math.min(max, Number(text.replace(/\D/g, '')) || 0)

function Result({ saving, noun }: { saving: number; noun: string }) {
  const amount = Math.round(saving)
  if (amount === 0) return <p className="result">No change to {noun}</p>
  return (
    <p className={`result ${amount > 0 ? 'is-gain' : 'is-loss'}`}>
      <strong>{dollars(Math.abs(amount))}</strong> a year {amount > 0 ? 'less' : 'more'} {noun}
    </p>
  )
}

function Sources({ items }: { items: Source[] }) {
  const unique = [...new Map(items.map((s) => [s.url, s])).values()]
  return (
    <ul className="sources">
      {unique.map((s) => (
        <li key={s.url}>
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            onClick={() => track({ name: 'source_opened', source: s.label })}
          >
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function App() {
  const [income, setIncome] = useState(80_000)
  const [scripts, setScripts] = useState(2)
  const [hasCard, setHasCard] = useState(false)
  const [baselineId, setBaselineId] = useState(taxPolicy.baselines[0].id)

  // Someone has used the calculator once they change an answer and then pause.
  // Only the fact that it happened is sent, never the answers.
  const firstAnswers = useRef(`${income}/${scripts}/${hasCard}`)
  useEffect(() => {
    if (`${income}/${scripts}/${hasCard}` === firstAnswers.current) return
    const timer = setTimeout(() => trackOnce({ name: 'calculation_completed' }), 1_500)
    return () => clearTimeout(timer)
  }, [income, scripts, hasCard])

  const now = taxPolicy.current
  const before = taxPolicy.baselines.find((b) => b.id === baselineId)!
  const taxBefore = taxBreakdown(income, before)
  const taxNow = taxBreakdown(income, now)

  const group = hasCard ? 'concession' : 'general'
  const scriptsBefore = medicines.before[group]
  const scriptsNow = medicines.now[group]
  const perYear = scripts * 12
  const costBefore = yearlyScriptCost(perYear, scriptsBefore)
  const costNow = yearlyScriptCost(perYear, scriptsNow)

  return (
    <>
      <header>
        <h1>What’s changed for me?</h1>
        <form className="sentence" onSubmit={(e) => e.preventDefault()}>
          My taxable income is{' '}
          <span className="money">
            $
            <input
              aria-label="Yearly taxable income in dollars"
              inputMode="numeric"
              value={income.toLocaleString('en-AU')}
              onChange={(e) => setIncome(toNumber(e.target.value, MAX_INCOME))}
              style={{ width: `${Math.max(3, income.toLocaleString('en-AU').length) + 0.5}ch` }}
            />
          </span>{' '}
          a year. I fill{' '}
          <input
            aria-label="Full-price scripts each month"
            inputMode="numeric"
            value={scripts}
            onChange={(e) => setScripts(toNumber(e.target.value, MAX_SCRIPTS))}
            style={{ width: '2.5ch' }}
          />{' '}
          full-price {scripts === 1 ? 'script' : 'scripts'} a month, and I{' '}
          <select
            aria-label="Concession card"
            value={hasCard ? 'yes' : 'no'}
            onChange={(e) => setHasCard(e.target.value === 'yes')}
          >
            <option value="no">don’t have</option>
            <option value="yes">have</option>
          </select>{' '}
          a concession card.
        </form>
        <p className="note">
          These answers stay in your browser. “Full-price” means a PBS script that costs you the
          maximum: {dollarsAndCents(scriptsNow.price)} today, or{' '}
          {dollarsAndCents(scriptsBefore.price)} in 2022.
        </p>
      </header>

      <main>
        <section aria-labelledby="tax-heading">
          <h2 id="tax-heading">Income tax</h2>
          <fieldset className="baselines">
            <legend>Compare today with</legend>
            {taxPolicy.baselines.map((b) => (
              <label key={b.id}>
                <input
                  type="radio"
                  name="baseline"
                  checked={b.id === baselineId}
                  onChange={() => setBaselineId(b.id)}
                />
                <span>{b.name}</span>
              </label>
            ))}
          </fieldset>

          <div aria-live="polite">
            <Result saving={taxBefore.tax - taxNow.tax} noun="income tax" />
          </div>
          <p>{before.history}</p>

          <IncomeChart income={income} before={before} now={now} />
          <input
            className="slider"
            type="range"
            aria-label="Move along incomes"
            min={0}
            max={CHART_MAX}
            step={1_000}
            value={Math.min(income, CHART_MAX)}
            onChange={(e) => setIncome(Number(e.target.value))}
          />

          <details>
            <summary>Show the maths</summary>
            <table>
              <thead>
                <tr>
                  <td />
                  <th scope="col">{before.name}</th>
                  <th scope="col">{now.name}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Tax from the rates</th>
                  <td>{dollars(taxBefore.beforeOffsets)}</td>
                  <td>{dollars(taxNow.beforeOffsets)}</td>
                </tr>
                <tr>
                  <th scope="row">Tax offsets used</th>
                  <td>−{dollars(taxBefore.offsetsUsed)}</td>
                  <td>−{dollars(taxNow.offsetsUsed)}</td>
                </tr>
                <tr className="total">
                  <th scope="row">Income tax</th>
                  <td>{dollars(taxBefore.tax)}</td>
                  <td>{dollars(taxNow.tax)}</td>
                </tr>
              </tbody>
            </table>
            <p>{now.history}</p>
            <Sources items={[...now.sources, ...before.sources]} />
          </details>
        </section>

        <section aria-labelledby="medicine-heading">
          <h2 id="medicine-heading">Medicines</h2>
          <div aria-live="polite">
            <Result saving={costBefore - costNow} noun="for scripts" />
          </div>
          <p>
            This compares 2026 prices with July 2022. {medicines.history[group]}
          </p>
          <details>
            <summary>Show the maths</summary>
            <table>
              <thead>
                <tr>
                  <td />
                  <th scope="col">{medicines.before.name}</th>
                  <th scope="col">{medicines.now.name}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Most you pay per script</th>
                  <td>{dollarsAndCents(scriptsBefore.price)}</td>
                  <td>{dollarsAndCents(scriptsNow.price)}</td>
                </tr>
                <tr>
                  <th scope="row">Safety net starts at</th>
                  <td>{dollarsAndCents(scriptsBefore.threshold)}</td>
                  <td>{dollarsAndCents(scriptsNow.threshold)}</td>
                </tr>
                <tr>
                  <th scope="row">Price after that</th>
                  <td>{dollarsAndCents(scriptsBefore.priceAfter)}</td>
                  <td>{dollarsAndCents(scriptsNow.priceAfter)}</td>
                </tr>
                <tr className="total">
                  <th scope="row">{perYear} scripts a year</th>
                  <td>{dollarsAndCents(costBefore)}</td>
                  <td>{dollarsAndCents(costNow)}</td>
                </tr>
              </tbody>
            </table>
            <Sources items={medicines.sources} />
          </details>
        </section>

        <Engage />

        <section aria-labelledby="limits-heading">
          <h2 id="limits-heading">What this leaves out</h2>
          <ul>
            <li>
              <strong>Inflation and pay rises.</strong> Both sides use the same income in plain
              dollars. A dollar bought more in 2022 than it does now.
            </li>
            <li>
              <strong>The Medicare levy.</strong> It is still 2%, but the income where it starts has
              risen, which helps some low earners.
            </li>
            <li>
              <strong>The $1,000 standard work deduction.</strong> It started in 2026–27 and could
              lower your taxable income further.
            </li>
            <li>
              <strong>Seniors’ offsets, HECS, family payments and everything else.</strong> This
              covers two policies, so it can’t tell you whether you’re better off overall.
            </li>
          </ul>
          <p>It is general information for Australian residents, not tax advice.</p>
        </section>

        <About />
      </main>

      <footer>
        <p>Draft for testing. Figures checked against official sources on 23 December 2026.</p>
        {/* Before publishing, confirm with the AEC whether an authorisation is needed.
            If it is, it must appear here in the footer. */}
      </footer>
    </>
  )
}

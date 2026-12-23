# What's changed for me?

A small calculator that shows how changes to Australian income tax and medicine
prices affect you. Fill in one sentence and it tells you what you gain or lose,
with the maths and official sources.

![The calculator, showing an $80,000 income compared with the 2021–22 tax rules](public/preview.png)

**This is a draft.** The figures were checked against official sources on
23 December 2026, but no tax or policy expert has reviewed them. It is general
information, not tax advice.

## What it compares

| Policy | Today | Compared with |
| --- | --- | --- |
| Income tax | 2026–27 rules | 2021–22 rules, 2023–24 rules, or the original Stage 3 plan |
| PBS medicines | 2026 prices | July 2022 prices |

The chart shows the change in tax at every income up to $250,000, so you can see
who gains and who loses.

## Principles

- **Every government gets the same rules.** Losses are shown as clearly as gains.
- **Show the maths.** Every result can be opened up and traced to a source.
- **Keep answers private.** Income, scripts, concession card status and results
  never leave the browser.
- **Independent.** I am not affiliated with, paid for or approved by the Labor
  Party.

## What it leaves out

- Inflation and pay rises: both sides use the same income in plain dollars.
- The Medicare levy, and changes to the income where it starts.
- The $1,000 standard work deduction that began in 2026–27.
- Seniors' offsets, HECS, family payments and all other policies.

It covers two policies, so it can't say whether someone is better off overall.

## Run it

```sh
pnpm install
pnpm dev
```

`pnpm test` checks the calculations against published ATO amounts and examples
worked by hand, and checks exactly what analytics sends. It needs a version of Node that can run TypeScript directly, such
as Node 24.

## Analytics and newsletter

Both are off by default. To turn them on, copy `.env.example` to `.env.local` and
fill in the values.

Analytics sends anonymous events to PostHog: visits, completed calculations,
sources opened, shares, newsletter clicks and answers to "Did you know about these
changes before today?". Each event includes the site the visitor came from and a
random ID that lasts until the page is reloaded. There are no cookies, and nothing
is sent if the browser signals Do Not Track or Global Privacy Control. The full
list is in `src/analytics/event.ts`.

In PostHog, also turn on **Discard client IP data** in the project settings.

To see where visitors come from, add a tag to links you post, such as
`?utm_source=reddit`.

## How it is made

Built with Vite, React and TypeScript.

| File | What it holds |
| --- | --- |
| `src/policies/*.json` | Rates, thresholds, history and sources |
| `src/calc/` | The calculations and their tests |
| `src/analytics/` | Every event the site can send, and the code that sends it |
| `src/Engage.tsx` | The question, share button, newsletter link and About section |
| `src/IncomeChart.tsx` | The chart of gains and losses by income |
| `src/App.tsx` | The page |

## Sources

- [ATO: resident tax rates](https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents)
- [ATO: low income tax offset](https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/tax-offsets-a-m/low-income-tax-offset)
- [ATO: low and middle income tax offsets](https://www.ato.gov.au/forms-and-instructions/low-and-middle-income-earner-tax-offsets)
- [PBS: prices and safety net history](https://www.pbs.gov.au/info/healthpro/explanatory-notes/front/fee)
- [2019 Act containing the original Stage 3 plan](https://www.legislation.gov.au/C2019A00052/asmade/2019-07-05/text/original/pdf)
- [2024 Act that replaced it](https://www.legislation.gov.au/C2024A00003/asmade/2024-03-05/text/original/pdf)
- [2026 Act freezing the $25 medicine price](https://www.legislation.gov.au/C2026A00115/latest/text)

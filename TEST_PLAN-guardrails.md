# Guardrails test plan

This plan is for the next engineer. Implement these tests on a branch from
`chore/guardrails`. Do not change tax or medicine policy figures. Do not weaken
lint rules.

`pnpm check` already runs lint, typecheck, the Node test suite and the Vite
build. The current suite covers published ATO amounts, a few hand-worked
savings, the July 2022 general safety-net crossing, and the analytics payload
shape. The cases below lock the remaining edges in `src/` and confirm the
suite is deterministic.

This adoption did not change calculation or analytics behaviour. Lint and
Stylelint were already clean under `@philcon93/eslint-config-babel` and
`@philcon93/stylelint-config` `v0.1.1`, so there is no lint-fix behaviour to
re-test beyond keeping `pnpm lint` green.

## How to add tests

Keep using Node's built-in runner, the same as `src/calc/calc.test.ts` and
`src/analytics/event.test.ts`:

```ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
```

Put new files next to the module they cover, named `*.test.ts`, so
`pnpm test` (`node --test "src/**/*.test.ts"`) picks them up. Import local
modules with the `.ts` extension. Load policy JSON with
`with { type: 'json' }`.

Use the existing `near()` helper (absolute difference `<= 0.01`) for money.
Do not snapshot whole UI trees.

## Tax: `src/calc/tax.ts`

Add `src/calc/tax.test.ts`, or extend `src/calc/calc.test.ts`. Cover every
baseline in `src/policies/income-tax.json`, including `original-stage-3`.

1. **Tax-free threshold.** For each rule set, `taxBreakdown(0, rules).tax`,
   `taxBreakdown(18_200, rules).beforeOffsets` and
   `taxBreakdown(18_200, rules).tax` are `0`. Income of `18_201` produces a
   positive `beforeOffsets`.

2. **Bracket joins.** Assert `beforeOffsets` at each published join, not only
   the ATO "base amounts" already in the suite:
   - 2026–27: `45_000`, `135_000`, `190_000`
   - 2021–22 and 2023–24: `45_000`, `120_000`, `180_000`
   - original Stage 3: `45_000` and `200_000`

   One dollar above a join must use the next rate. Example for 2026–27:
   `taxBreakdown(45_001, now).beforeOffsets` is
   `taxBreakdown(45_000, now).beforeOffsets + 0.3`.

3. **Low income tax offset phase-out.** The existing table checks `37_500`,
   `45_000`, `66_667` and `70_000`. Also assert:
   - `lowIncomeOffset(0) === 700`
   - `lowIncomeOffset(37_501)` is `700 - 0.05`
   - `lowIncomeOffset(45_001)` is `325 - 0.015`
   - the first income where the offset is fully gone: search upward from
     `66_667` and assert the offset is `0` from that point on

4. **2021–22 low and middle income offset.** Existing tests cover `37_000`,
   `48_000`, `90_000`, `125_999` and `126_000`. Also assert:
   - `lowMiddleIncomeOffset(0) === 675`
   - `lowMiddleIncomeOffset(37_001)` is `675 + 0.075`
   - `lowMiddleIncomeOffset(48_001) === 1_500`
   - `lowMiddleIncomeOffset(90_001)` is `1_500 - 0.03`
   - incomes at or above `126_000` stay `0`

5. **Offsets cannot refund tax.** Keep the existing `20_000` / 2021–22 case.
   Add `taxBreakdown(18_200, y2022)`: `beforeOffsets` is `0`, `offsetsUsed` is
   `0`, `tax` is `0`. For an income where offsets exceed tax, `offsetsUsed`
   equals `beforeOffsets` and `tax` is `0`. For `80_000` under 2026–27,
   `offsetsUsed` is `0` because the low income offset has already phased out
   and LMITO does not apply.

6. **`taxSaving` sign.** Positive means less tax under `now`. Recompute one
   existing example from `taxBreakdown` rather than a second magic number:
   `taxSaving(80_000, y2022, now) === taxBreakdown(80_000, y2022).tax - taxBreakdown(80_000, now).tax`.
   Also assert `taxSaving(income, now, now) === 0` for `0`, `80_000` and
   `200_000`.

## Medicines: `src/calc/medicines.ts`

Add `src/calc/medicines.test.ts`, or extend `src/calc/calc.test.ts`. Work in
the same cent rounding the implementation uses.

The implementation charges `Math.ceil(threshold / price)` scripts at the full
price, then `priceAfter`. Tests should use that rule, not a rounded dollar
guess.

1. **Zero and one script.** `yearlyScriptCost(0, rules) === 0` and
   `yearlyScriptCost(1, rules) === rules.price` for all four rule sets
   (`before`/`now` × `general`/`concession`).

2. **Last full-price script and the next one.** For each rule set, let
   `full = Math.ceil(threshold / price)`. Then:
   - `yearlyScriptCost(full, rules) === full * price`
   - `yearlyScriptCost(full + 1, rules) === full * price + priceAfter`

   The existing general 2022 case (`36` scripts → `$1,494.30`) is the
   `full + 1` point for that rule set. Add the matching points for 2026
   general, 2022 concession and 2026 concession.

3. **Concession safety net is free after the crossing.** Existing tests show
   2022 concession cost stays `$244.80` from 36 to 60 scripts. Add the 2026
   concession crossing: cost at the last full-price script equals cost at 60
   scripts, and both equal `full * 7.70`.

4. **General 2026 still has a reduced price, not a free one.** After the 2026
   general crossing, each extra script adds `$7.70`, not `$0`.

## Analytics: `src/analytics/event.ts`

Extend `src/analytics/event.test.ts`.

1. **`utm_source` wins over the referrer.**
   `cameFrom({ referrer: 'https://www.reddit.com/r/australia', search: '?utm_source=newsletter' })`
   is `'newsletter'`.

2. **Tag rules.** Accept `A_b-1.2` and lower-case it. Reject an empty tag, a
   41-character tag, a tag with a space, and `me@example.com`. Rejected tags
   fall through to the referrer host, or `'direct'` when the referrer is
   empty.

3. **Referrer host.** `https://www.example.com/path?q=1` becomes
   `example.com`. `https://news.example.com` stays `news.example.com`. A
   non-URL referrer such as `'not a url'` becomes `'direct'`.

4. **Payload never includes visit answers.** For
   `{ name: 'page_opened' }`, `{ name: 'calculation_completed' }`,
   `{ name: 'source_opened', source: 'ATO resident tax rates' }`,
   `{ name: 'share_clicked' }` and `{ name: 'newsletter_clicked' }`,
   `toPayload` must contain only `api_key`, `event`, `distinct_id` and
   `properties`. `properties` may include `source` when the event has it,
   plus `came_from`, `$process_person_profile: false` and
   `$geoip_disable: true`. It must not contain `income`, `scripts`,
   `hasCard`, `tax`, `saving` or the raw `search` string.

5. **Search string is not copied.** A visit with
   `search: '?income=80000&utm_source=share'` still reports
   `came_from: 'share'` and does not put `80000` anywhere in the payload.

## Formatting: `src/format.ts`

Add `src/format.test.ts`.

1. `dollars(0)` is `$0`. `dollars(1234.4)` and `dollars(1234.5)` follow
   `Math.round` then `en-AU` currency with no cents.
2. `dollarsAndCents(25)` is `$25.00`. `dollarsAndCents(42.5)` is `$42.50`.
3. Negative values keep the minus sign, because a tax increase is shown as a
   positive "more tax" amount only after `Math.abs` in the UI.

## Input clamping in the page

`toNumber` in `src/App.tsx` is not exported. Do not export it just for tests
unless a later change already needs that. If you do extract it, cover:

- `''`, `'abc'` and `'$'` become `0`
- `'80,000'` becomes `80000`
- values above `MAX_INCOME` (`10_000_000`) or `MAX_SCRIPTS` (`50`) clamp to
  the max
- a leading minus is stripped because non-digits are removed

Until then, leave this as a documented gap rather than a React render test.

## Guardrails themselves

These are checks to run, not new product tests:

1. `pnpm exec tsc --version` prints `Version 7.1.2`.
2. `package.json` still has a plain `"typescript": "^7.1.2"` dependency and
   no TypeScript 6 alias.
3. `pnpm lint` stays green. If you add a fixture, do not commit it; the
   shared packages already own the ban fixtures.
4. `pnpm exec guardrails check-authors --range origin/main..HEAD` accepts
   commits authored as `13529653+philcon93@users.noreply.github.com`.

## Repeat the suite

After the new tests land, run the existing suite three times and confirm it
passes every time:

```bash
pnpm test:repeat 3 test
```

`test:repeat` defaults to five runs of `pnpm test`. The command above is the
determinism check for this plan. The script must exit non-zero on the first
failure. Do not wrap `pnpm test` in a hand-rolled loop.

Then run:

```bash
pnpm check
```

## Out of scope

- Do not add browser or Playwright tests in this pass.
- Do not add screenshot capture.
- Do not change `src/policies/*.json`.
- Do not send analytics from tests.
- `src/analytics/track.ts` talks to `document`, `navigator` and `fetch`.
  Leave it untested here unless you first inject those dependencies.

## Shared tooling

Author checks, hooks, lint fixtures and the reusable CI workflow live in
[philcon93/dev-config](https://github.com/philcon93/dev-config). This repo
keeps `commit-authors.json` and the product tests above.

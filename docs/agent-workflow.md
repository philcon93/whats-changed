# Agent workflow

How to verify work in this repo.

## Fresh cloud workspace

```bash
pnpm install
pnpm exec guardrails workspace
```

Run this before the first `pnpm check`. It installs the pnpm version this repo pins.

## Required checks

From the repo root:

```bash
pnpm check
```

That runs lint, typecheck, unit tests and build. CI runs the same command through the shared checks workflow.

## Screenshots

This repo has no screenshot script. Check the calculator at 390px and at desktop width on the preview before considering UI work done.

## Test readiness

Wait for a component's ready signal (visible role, text, `data-ready`, network idle tied to that view) before asserting or sending the next event. Do not retry clicks or keypresses hoping the UI will catch up.

## Live check

Tests can pass while the live site is broken. After a merge reaches production, and before saying that a change is live, open the live site and use the thing that changed.

## Flaky suites

Re-run a failing or suspect suite with the repeat command instead of looping by hand:

```bash
pnpm test:repeat
pnpm test:repeat 10 test
```

Default is 5 repeats of `pnpm test`.
